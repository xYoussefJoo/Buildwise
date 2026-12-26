using Buildwise.Application.Placement;
using Buildwise.Application.Scoring;

var placement = new InMemoryPlacementAssignmentService(new[] { new PlacementForm("ts-a", "ts", "junior"), new PlacementForm("ts-b", "ts", "junior") });
var first = placement.Assign("member-1", "ts", "junior");
var second = placement.Assign("member-1", "ts", "junior");
Assert.True(first.FormId != second.FormId, "assignment reuses a form");

var scorer = new DeterministicFindingScorer();
var result = scorer.Score(
    new[] { new ExpectedFinding("src/a.ts", 2, 3, "correctness", "bug-1"), new ExpectedFinding("src/b.ts", 4, 4, "security", "bug-2") },
    new[] { new SubmittedFinding("src/a.ts", 2, 3, "correctness"), new SubmittedFinding("src/x.ts", 1, 1, "performance") });
Assert.Equal(1, result.CaughtCount); Assert.Equal(1, result.MissedCount); Assert.Equal(1, result.FalseAlarmCount); Assert.Equal("review_pending", result.Status);
Console.WriteLine("PASS fresh A/B assignment and deterministic one-to-one scoring");
sealed class Assert { public static void True(bool value,string message){if(!value)throw new Exception(message);} public static void Equal<T>(T a,T b){if(!EqualityComparer<T>.Default.Equals(a,b))throw new Exception($"Expected {a}, got {b}");} }
