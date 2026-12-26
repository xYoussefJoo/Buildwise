namespace Buildwise.Application.Scoring;

public sealed record ExpectedFinding(string File, int FromLine, int ToLine, string Category, string BugId);
public sealed record SubmittedFinding(string File, int FromLine, int ToLine, string Category);
public sealed record DeterministicScore(string Status, int CaughtCount, int MissedCount, int FalseAlarmCount, IReadOnlyList<string> CaughtBugIds, IReadOnlyList<string> MissedBugIds);
public sealed class DeterministicFindingScorer
{
    public DeterministicScore Score(IReadOnlyList<ExpectedFinding> expected, IReadOnlyList<SubmittedFinding> submitted)
    {
        var remaining = expected.ToList(); var caught = new List<string>(); var falseAlarms = 0;
        foreach (var finding in submitted)
        {
            var index = remaining.FindIndex(x => x.File == finding.File && x.FromLine == finding.FromLine && x.ToLine == finding.ToLine && x.Category.Equals(finding.Category, StringComparison.OrdinalIgnoreCase));
            if (index >= 0) { caught.Add(remaining[index].BugId); remaining.RemoveAt(index); } else falseAlarms++;
        }
        return new DeterministicScore("review_pending", caught.Count, remaining.Count, falseAlarms, caught, remaining.Select(x => x.BugId).ToArray());
    }
}
