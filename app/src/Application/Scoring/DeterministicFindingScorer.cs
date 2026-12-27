namespace Buildwise.Application.Scoring;

public sealed record ExpectedFinding(string File, int FromLine, int ToLine, string Category, string BugId,
    IReadOnlyList<string>? AlternativeCategories = null, bool IsDistractor = false)
{
    public bool Matches(SubmittedFinding finding) =>
        File == finding.File && FromLine <= finding.ToLine && finding.FromLine <= ToLine &&
        (Category.Equals(finding.Category, StringComparison.OrdinalIgnoreCase) ||
         AlternativeCategories?.Contains(finding.Category, StringComparer.OrdinalIgnoreCase) == true);
}
public sealed record SubmittedFinding(string File, int FromLine, int ToLine, string Category);
public sealed record DeterministicScore(string Status, int CaughtCount, int MissedCount, int FalseAlarmCount, IReadOnlyList<string> CaughtBugIds, IReadOnlyList<string> MissedBugIds);
public sealed class DeterministicFindingScorer
{
    public DeterministicScore Score(IReadOnlyList<ExpectedFinding> expected, IReadOnlyList<SubmittedFinding> submitted)
    {
        // Submission order defines the numeric FindingDto IDs. Keep only the first copy.
        var findings = submitted.DistinctBy(f => (f.File, f.FromLine, f.ToLine, f.Category.ToUpperInvariant())).ToArray();
        var bugs = expected.Where(x => !x.IsDistractor).ToArray();
        var matched = Match(bugs, findings);
        var caught = matched.Values.Order(StringComparer.Ordinal).ToArray();
        var missed = bugs.Select(x => x.BugId).Except(caught).Order(StringComparer.Ordinal).ToArray();
        var remaining = findings.Where((_, index) => !matched.ContainsKey(index)).ToArray();
        var falseAlarms = Match(expected.Where(x => x.IsDistractor), remaining).Count;
        return new("review_pending", caught.Length, missed.Length, falseAlarms, caught, missed);
    }

    private static Dictionary<int, string> Match(IEnumerable<ExpectedFinding> targets, SubmittedFinding[] findings)
    {
        // Several ranges may identify the same target. Each target and finding has capacity one.
        var edges = targets.GroupBy(t => t.BugId).ToDictionary(group => group.Key,
            group => Enumerable.Range(0, findings.Length).Where(i => group.Any(t => t.Matches(findings[i]))).ToArray());
        var assigned = new Dictionary<int, string>();
        foreach (var id in edges.Keys.Order(StringComparer.Ordinal))
            Assign(id, new bool[findings.Length]);
        return assigned;

        // An augmenting path can move an earlier broad match to free a narrower match.
        bool Assign(string id, bool[] visited)
        {
            foreach (var index in edges[id])
            {
                if (visited[index]) continue;
                visited[index] = true;
                if (assigned.TryGetValue(index, out var prior) && !Assign(prior, visited)) continue;
                assigned[index] = id;
                return true;
            }
            return false;
        }
    }
}
