using Buildwise.Application.Scoring;
using Buildwise.Domain;

namespace Buildwise.Application;

public sealed record FindingRequest(string File, int FromLine, int ToLine, string Category, string Explanation);

public sealed class UpdateDraftHandler(IAttemptStore repository)
{
    public AttemptDto Handle(Guid id, string ownerId, IReadOnlyList<FindingRequest> findings)
    {
        var attempt = repository.GetOwned(id.ToString(), ownerId).Copy();
        var priorCount = attempt.Findings.Count;
        try
        {
            foreach (var input in findings)
                attempt.SaveDraft(new FindingInput(input.File, input.FromLine, input.ToLine, input.Category, input.Explanation));
        }
        catch (DomainRuleException ex) { throw new ArgumentException(ex.Message, ex); }
        if (!repository.TrySave(attempt, priorCount, null, null)) throw new AttemptConflictException();
        return CreateAttemptHandler.ToDto(attempt);
    }
}

public sealed class SubmitAttemptHandler(IAttemptStore repository, IExpectedFindings keys)
{
    public AttemptDto Handle(Guid id, string ownerId, string idempotencyKey)
    {
        if (string.IsNullOrWhiteSpace(idempotencyKey)) throw new ArgumentException("Idempotency key is required.");
        var attempt = repository.GetOwned(id.ToString(), ownerId).Copy();
        if (attempt.SubmittedAt != null) return CreateAttemptHandler.ToDto(attempt);

        var expected = keys.Read(attempt.ContentStableId, attempt.ContentVersion, attempt.Kind);
        var submitted = attempt.Findings.Select(f => new SubmittedFinding(f.File, f.FromLine, f.ToLine, f.Category)).ToArray();
        var score = new DeterministicFindingScorer().Score(expected, submitted);
        var result = new ResultDto(score.Status, score.CaughtCount, score.MissedCount, score.FalseAlarmCount, true, null, null);
        attempt.Submit();
        if (!repository.TrySave(attempt, submitted.Length, idempotencyKey, result))
        {
            attempt = repository.GetOwned(id.ToString(), ownerId);
            if (attempt.SubmittedAt == null) throw new AttemptConflictException();
        }
        return CreateAttemptHandler.ToDto(attempt);
    }
}
