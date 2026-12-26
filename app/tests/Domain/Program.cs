using Buildwise.Domain;

var tests = new (string Name, Action Run)[]
{
    ("attempt pins content and starts draft", () =>
    {
        var content = new ContentVersion("dd-002-ts", 1, ContentKind.DailyDiff, Track.TypeScript, Level.Junior);
        var attempt = Attempt.Start("a1", "member-1", content);
        Assert.Equal(AttemptStatus.Draft, attempt.Status);
        Assert.Equal(content.StableId, attempt.ContentStableId);
        Assert.Equal(content.Version, attempt.ContentVersion);
    }),
    ("submit is one-way and duplicate submit is idempotent", () =>
    {
        var content = new ContentVersion("dd-002-ts", 1, ContentKind.DailyDiff, Track.TypeScript, Level.Junior);
        var attempt = Attempt.Start("a1", "member-1", content);
        attempt.Submit();
        Assert.Equal(AttemptStatus.ScoringPending, attempt.Status);
        attempt.Submit();
        Assert.Equal(AttemptStatus.ScoringPending, attempt.Status);
        Assert.Throws<DomainRuleException>(() => attempt.SaveDraft(new FindingInput("src/a.ts", 2, 1, "bug", "bad")));
    }),
    ("draft accepts ordered findings and rejects duplicates", () =>
    {
        var content = new ContentVersion("dd-002-ts", 1, ContentKind.DailyDiff, Track.TypeScript, Level.Junior);
        var attempt = Attempt.Start("a1", "member-1", content);
        attempt.SaveDraft(new FindingInput("src/a.ts", 2, 3, "correctness", "explanation"));
        Assert.Throws<DomainRuleException>(() => attempt.SaveDraft(new FindingInput("src/a.ts", 3, 2, "correctness", "bad")));
        Assert.Throws<DomainRuleException>(() => attempt.SaveDraft(new FindingInput("src/a.ts", 2, 3, "correctness", "duplicate")));
    }),
};

foreach (var test in tests) { test.Run(); Console.WriteLine($"PASS {test.Name}"); }

static class Assert
{
    public static void Equal<T>(T expected, T actual) { if (!EqualityComparer<T>.Default.Equals(expected, actual)) throw new Exception($"Expected {expected}, got {actual}"); }
    public static void Throws<T>(Action action) where T : Exception { try { action(); } catch (T) { return; } throw new Exception($"Expected {typeof(T).Name}"); }
}
