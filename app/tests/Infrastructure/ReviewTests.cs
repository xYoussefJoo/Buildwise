using Buildwise.Application;
using Buildwise.Application.Identity;
using Buildwise.Infrastructure;
using Buildwise.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

internal static class ReviewTests
{
    private sealed class Roles : IPilotRoles
    {
        public string Role(string memberId) => memberId switch
        {
            "admin" => "admin", "reviewer" or "unassigned" => "reviewer", _ => "member"
        };
        public string? ReviewerFor(Guid id) => "reviewer";
    }

    public static void Check(string path)
    {
        var reviews = new ReviewService(path, new Roles());
        var attempts = new SqliteAttemptRepository(path);
        var provider = new SyntheticLearnerContent();
        var create = new CreateAttemptHandler(attempts, provider);
        var draft = create.Handle(new("sample", 1, "DailyDiff"), "author");
        var submit = new SubmitAttemptHandler(attempts, new SyntheticExpectedFindings());
        var grade = new ReviewScore(2, "Strong test case", "Reviewed rationale");
        Reject<ReviewConflictException>(() => reviews.Grade("admin", draft.Id, grade));
        new UpdateDraftHandler(attempts, provider).Handle(draft.Id, "author", [new("a.ts", 1, 1, "bug", "Example")], 0);
        var initial = submit.Handle(draft.Id, "author", "final", 1);
        var own = create.Handle(new("sample", 1, "DailyDiff"), "reviewer");
        submit.Handle(own.Id, "reviewer", "own", 0);
        Reject<UnauthorizedAccessException>(() => reviews.List("author"));
        Reject<UnauthorizedAccessException>(() => reviews.Grade("author", draft.Id, grade));
        Reject<UnauthorizedAccessException>(() => reviews.Grade("unassigned", draft.Id, grade));
        Reject<UnauthorizedAccessException>(() => reviews.Grade("reviewer", own.Id, grade));
        if (reviews.List("unassigned").Count != 0 ||
            reviews.List("reviewer").Any(item => item.Id == own.Id) ||
            reviews.List("reviewer").Single(item => item.Id == draft.Id).Findings.Count != 1)
            throw new Exception("Review scope leaked or missing");
        Reject<ArgumentException>(() => reviews.Grade("reviewer", draft.Id, grade with { Score = 3 }));
        Reject<ArgumentException>(() => reviews.Grade("reviewer", draft.Id, grade with { Reason = "" }));
        if (reviews.Grade("reviewer", draft.Id, grade).Revision != 1 ||
            reviews.Grade("reviewer", draft.Id, grade).Revision != 1 ||
            reviews.Grade("admin", draft.Id, grade with { Score = 1, Reason = "Correction" }).Revision != 2)
            throw new Exception("Revision history or replay incorrect");
        var result = new GetAttemptResultHandler(attempts).Handle(draft.Id, "author");
        if (result is not { Status: "scored", Caught: 1, Missed: 1, HumanReviewPending: false,
            ExplanationScores: [1], Feedback: "Strong test case" } ||
            submit.Handle(draft.Id, "author", "final", 1).SubmittedAt != initial.SubmittedAt)
            throw new Exception("Review changed submission or deterministic scores");

        var placements = new PlacementWorkspace(path, TimeProvider.System);
        var p = placements.Start("author", "dotnet", "mid");
        placements.Save("author", p.PlacementId, new([
            new(p.File.Path, 2, 2, "correctness", "Quantity"),
            new(p.File.Path, 3, 4, "correctness", "Boundary")
        ], "Design response"));
        placements.Submit("author", p.PlacementId);
        Reject<ArgumentException>(() => reviews.Grade("reviewer", p.PlacementId, grade with { Score = 11 }));
        reviews.Grade("reviewer", p.PlacementId, grade with { Score = 6 });
        if (placements.Result("author", p.PlacementId) is not { DesignScore: 6, Recommendation: "mid", Status: "scored" })
            throw new Exception("Mid threshold incorrect");
        reviews.Grade("admin", p.PlacementId, grade with { Score = 5 });
        if (placements.Submit("author", p.PlacementId).Recommendation != "junior" ||
            placements.Get("author", p.PlacementId).DesignResponse != "Design response")
            throw new Exception("Placement revision or immutable design response incorrect");
        using var db = new BuildwiseDb(path);
        var count = db.Database.SqlQuery<int>($"SELECT COUNT(*) AS Value FROM ReviewRevisions WHERE TargetId = {draft.Id}").Single();
        if (count != 2) throw new Exception("Missing revision audit");
        Console.WriteLine("PASS review assignment, self-review rejection, score bounds, audit revisions, replay and placement thresholds");
    }

    private static void Reject<T>(Action action) where T : Exception
    {
        try { action(); } catch (T) { return; }
        throw new Exception($"Expected {typeof(T).Name}");
    }
}
