using Buildwise.Application.Scoring;
using Buildwise.Domain;

namespace Buildwise.Application;

public sealed record FindingRequest(string File, int FromLine, int ToLine, string Category, string Explanation);

public sealed class UpdateDraftHandler(IAttemptStore repository, ILearnerContentProvider provider)
{
    private static readonly HashSet<string> Categories = new(StringComparer.OrdinalIgnoreCase)
    {
        "bug", "correctness", "reliability", "performance", "security", "maintainability", "other"
    };

    public AttemptDto Handle(Guid id, string ownerId, IReadOnlyList<FindingRequest> findings,
        int? revision = null, bool replace = false)
    {
        var attempt = repository.GetOwned(id.ToString(), ownerId).Copy();
        var priorRevision = attempt.Revision;
        if (!revision.HasValue) throw new ArgumentException("Draft revision is required.");
        if (attempt.SubmittedAt != null || (revision.HasValue && revision != priorRevision))
            throw new AttemptConflictException();
        if (findings is null) throw new ArgumentException("Findings are required.");
        var content = provider.Resolve(attempt.ContentStableId, attempt.ContentVersion, attempt.Kind)?.Projection
            ?? throw new ContentUnavailableException();
        var lines = content.Files.ToDictionary(file => file.Path,
            file => file.Diff.TrimEnd('\r', '\n').Count(c => c == '\n') + 1, StringComparer.Ordinal);
        try
        {
            attempt.BeginEdit(replace);
            foreach (var input in findings)
            {
                if (input is null || string.IsNullOrWhiteSpace(input.File) || !lines.TryGetValue(input.File, out var count)
                    || input.ToLine > count || !Categories.Contains(input.Category))
                    throw new ArgumentException("Invalid finding location or category.");
                attempt.SaveDraft(new FindingInput(input.File, input.FromLine, input.ToLine,
                    input.Category.ToLowerInvariant(), input.Explanation));
            }
        }
        catch (DomainRuleException ex) { throw new ArgumentException(ex.Message, ex); }
        if (!repository.TrySave(attempt, priorRevision, null, null)) throw new AttemptConflictException();
        return CreateAttemptHandler.ToDto(attempt);
    }
}

public sealed class SubmitAttemptHandler(IAttemptStore repository, IExpectedFindings keys)
{
    public AttemptDto Handle(Guid id, string ownerId, string idempotencyKey, int? revision = null)
    {
        if (string.IsNullOrWhiteSpace(idempotencyKey)) throw new ArgumentException("Idempotency key is required.");
        var attempt = repository.GetOwned(id.ToString(), ownerId).Copy();
        if (!revision.HasValue) throw new ArgumentException("Draft revision is required.");
        if (attempt.SubmittedAt != null) return CreateAttemptHandler.ToDto(attempt);
        if (revision != attempt.Revision) throw new AttemptConflictException();

        var expected = keys.Read(attempt.ContentStableId, attempt.ContentVersion, attempt.Kind);
        var submitted = attempt.Findings.Select(f => new SubmittedFinding(f.File, f.FromLine, f.ToLine, f.Category)).ToArray();
        var score = new DeterministicFindingScorer().Score(expected, submitted);
        var result = new ResultDto(score.Status, score.CaughtCount, score.MissedCount, score.FalseAlarmCount, true, null, null);
        attempt.Submit();
        if (!repository.TrySave(attempt, attempt.Revision, idempotencyKey, result))
        {
            attempt = repository.GetOwned(id.ToString(), ownerId);
            if (attempt.SubmittedAt == null) throw new AttemptConflictException();
        }
        return CreateAttemptHandler.ToDto(attempt);
    }
}
