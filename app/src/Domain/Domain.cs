namespace Buildwise.Domain;

public enum ContentKind { DailyDiff, Scenario, Placement }
public enum Track { TypeScript, DotNet }
public enum Level { Junior, Mid }
public enum AttemptStatus { Draft, Submitted, ScoringPending, ReviewPending, Scored, Invalid, Disputed, Void, Abandoned }
public sealed class DomainRuleException : InvalidOperationException { public DomainRuleException(string message) : base(message) { } }

public sealed record ContentVersion
{
    public ContentVersion(string stableId, int version, ContentKind kind, Track track, Level level)
    { if (string.IsNullOrWhiteSpace(stableId)) throw new DomainRuleException("Content stable ID is required"); if (version < 1) throw new DomainRuleException("Content version must be positive"); StableId=stableId; Version=version; Kind=kind; Track=track; Level=level; }
    public string StableId { get; } public int Version { get; } public ContentKind Kind { get; } public Track Track { get; } public Level Level { get; }
}
public sealed record FindingInput
{
    public FindingInput(string file, int fromLine, int toLine, string category, string explanation)
    { if (string.IsNullOrWhiteSpace(file)) throw new DomainRuleException("Finding file is required"); if (fromLine < 1 || toLine < fromLine) throw new DomainRuleException("Finding lines must be positive and ordered"); if (string.IsNullOrWhiteSpace(category)) throw new DomainRuleException("Finding category is required"); if (string.IsNullOrWhiteSpace(explanation) || explanation.Length > 4000) throw new DomainRuleException("Finding explanation is required and limited to 4000 characters"); File=file; FromLine=fromLine; ToLine=toLine; Category=category; Explanation=explanation; }
    public string File { get; } public int FromLine { get; } public int ToLine { get; } public string Category { get; } public string Explanation { get; }
}
public sealed class Attempt
{
    private List<FindingInput> findings = [];
    private Attempt(string id, string ownerId, ContentVersion content) { Id=id; OwnerId=ownerId; ContentStableId=content.StableId; ContentVersion=content.Version; Kind=content.Kind; Status=AttemptStatus.Draft; StartedAt=DateTimeOffset.UtcNow; }
    public string Id { get; } public string OwnerId { get; } public string ContentStableId { get; } public int ContentVersion { get; } public ContentKind Kind { get; } public AttemptStatus Status { get; private set; } public DateTimeOffset StartedAt { get; private set; } public DateTimeOffset? SubmittedAt { get; private set; } public IReadOnlyList<FindingInput> Findings => findings;
    public static Attempt Start(string id, string ownerId, ContentVersion content) { if (string.IsNullOrWhiteSpace(id) || string.IsNullOrWhiteSpace(ownerId)) throw new DomainRuleException("Attempt ID and owner are required"); ArgumentNullException.ThrowIfNull(content); return new Attempt(id, ownerId, content); }
    public Attempt Copy()
    {
        var copy = (Attempt)MemberwiseClone();
        copy.findings = [.. findings];
        return copy;
    }

    public int Revision { get; private set; }
    public int Ordinal { get; private set; } = 1;
    public void SetOrdinal(int ordinal) => Ordinal = ordinal;
    public void BeginEdit(bool replace)
    {
        if (Status != AttemptStatus.Draft) throw new DomainRuleException("Attempt is locked.");
        if (replace) findings.Clear();
        Revision++;
    }

    public static Attempt Restore(string id, string ownerId, ContentVersion content, DateTimeOffset startedAt,
        IEnumerable<FindingInput> savedFindings, DateTimeOffset? submittedAt, int revision = 0, int ordinal = 1)
    {
        var attempt = Start(id, ownerId, content);
        attempt.StartedAt = startedAt;
        attempt.Revision = revision;
        attempt.Ordinal = ordinal;
        foreach (var finding in savedFindings) attempt.SaveDraft(finding);
        if (submittedAt.HasValue)
        {
            attempt.Submit();
            attempt.SubmittedAt = submittedAt;
        }
        return attempt;
    }

    public void SaveDraft(FindingInput finding) { if (Status != AttemptStatus.Draft) throw new DomainRuleException("Only draft attempts can be edited"); ArgumentNullException.ThrowIfNull(finding); if (findings.Count >= 200) throw new DomainRuleException("An attempt cannot contain more than 200 findings"); if (findings.Any(x => x.File == finding.File && x.FromLine == finding.FromLine && x.ToLine == finding.ToLine && x.Category == finding.Category)) throw new DomainRuleException("Duplicate finding"); findings.Add(finding); }
    public void Submit() { if (Status is AttemptStatus.ScoringPending or AttemptStatus.Submitted or AttemptStatus.ReviewPending or AttemptStatus.Scored) return; if (Status != AttemptStatus.Draft) throw new DomainRuleException($"Attempt cannot be submitted from {Status}"); Status=AttemptStatus.ScoringPending; SubmittedAt=DateTimeOffset.UtcNow; }
    public void Abandon() { if (Status != AttemptStatus.Draft) throw new DomainRuleException("Only draft attempts can be abandoned"); Status=AttemptStatus.Abandoned; }
}
