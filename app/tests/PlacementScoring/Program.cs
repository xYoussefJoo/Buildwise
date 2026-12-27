using Buildwise.Application.Placement;
using Buildwise.Application.Scoring;
using Buildwise.Infrastructure;
using Buildwise.Domain;

var placement = new InMemoryPlacementAssignmentService(new[] { new PlacementForm("ts-a", "ts", "junior"), new PlacementForm("ts-b", "ts", "junior") });
var first = placement.Assign("member-1", "ts", "junior");
var second = placement.Assign("member-1", "ts", "junior");
Assert.True(first.FormId != second.FormId, "assignment reuses a form");

var scorer = new DeterministicFindingScorer();
var result = scorer.Score(
    new[] { new ExpectedFinding("src/a.ts", 2, 3, "correctness", "bug-1"), new ExpectedFinding("src/b.ts", 4, 4, "security", "bug-2") },
    new[] { new SubmittedFinding("src/a.ts", 2, 3, "correctness"), new SubmittedFinding("src/x.ts", 1, 1, "performance") });
Assert.Equal(1, result.CaughtCount); Assert.Equal(1, result.MissedCount); Assert.Equal(0, result.FalseAlarmCount); Assert.Equal("review_pending", result.Status);
var ambiguous = new ExpectedFinding[]
{
    new("a.ts", 1, 4, "bug", "a"),
    new("a.ts", 1, 1, "bug", "b")
};
var candidates = new SubmittedFinding[]
{
    new("a.ts", 1, 1, "bug"),
    new("a.ts", 4, 5, "bug")
};
Assert.Equal(2, scorer.Score(ambiguous, candidates).CaughtCount);
Assert.Equal("a", scorer.Score(ambiguous.Reverse().ToArray(), [candidates[0]]).CaughtBugIds.Single());
Assert.Equal(1, scorer.Score(ambiguous, [candidates[0], candidates[0] with { Category = "BUG" }]).CaughtCount);
var mixed = scorer.Score([
    new("a.ts", 2, 3, "bug", "primary", ["correctness"]),
    new("a.ts", 2, 3, "correctness", "shadow", IsDistractor: true),
    new("b.ts", 1, 3, "performance", "d1", IsDistractor: true),
    new("b.ts", 2, 2, "performance", "d1", IsDistractor: true)
], [
    new("a.ts", 3, 4, "Correctness"),
    new("b.ts", 1, 1, "performance"),
    new("b.ts", 2, 2, "performance"),
    new("b.ts", 3, 3, "other")
]);
Assert.Equal(1, mixed.CaughtCount);
Assert.Equal(0, mixed.MissedCount);
Assert.Equal(1, mixed.FalseAlarmCount);
Console.WriteLine("PASS maximum overlap matching, alternative categories, distinct distractors and unlisted findings");
Console.WriteLine("PASS fresh A/B assignment and deterministic one-to-one scoring");
var provider = new SyntheticLearnerContent();
var keys = new SyntheticExpectedFindings();
foreach (var track in new[] { "ts", "dotnet" })
foreach (var level in new[] { "junior", "mid" })
{
    var id = $"pagination-{track}-{level}";
    var content = provider.Resolve(id, 1, ContentKind.DailyDiff) ?? throw new Exception($"Missing {id}");
    Assert.Equal(level, content.Projection.Level);
    Assert.Equal(track, content.Projection.Track);
    Assert.True(provider.Resolve(id, 2, ContentKind.DailyDiff) is null, "unknown version returned content");
    var file = content.Projection.Files.Single();
    var score = scorer.Score(keys.Read(id, 1, ContentKind.DailyDiff), [new(file.Path, 3, 3, "correctness")]);
    Assert.Equal(1, score.CaughtCount);
    Assert.Equal(0, score.MissedCount);
    Assert.Equal(0, score.FalseAlarmCount);
}
Console.WriteLine("PASS synthetic Junior/Mid TypeScript and .NET equivalent pinned practice");
sealed class Assert { public static void True(bool value,string message){if(!value)throw new Exception(message);} public static void Equal<T>(T a,T b){if(!EqualityComparer<T>.Default.Equals(a,b))throw new Exception($"Expected {a}, got {b}");} }
