using System.Text.Json;
using Buildwise.Application;
using Buildwise.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

internal static class AnalyticsTests
{
    public static void Check(string path)
    {
        const string owner = "analytics-owner";
        var progress = new Progress(path);
        var empty = progress.Read(owner);
        if (empty.DailyPractice.Count != 0 || empty.CategoryBreakdown.Count != 0 ||
            empty.RecommendedFocus != null || empty.CatchRate != null)
            throw new Exception("empty analytics invented evidence");

        using var db = new BuildwiseDb(path);
        var start = new DateTimeOffset(2026, 12, 10, 10, 0, 0, TimeSpan.Zero);
        void Add(string actor, string exercise, int ordinal, int hours, int caught, int missed,
            string category, decimal? explanation = null)
        {
            var id = Guid.NewGuid().ToString();
            var at = start.AddHours(hours);
            var score = JsonSerializer.Serialize(new ResultDto(explanation.HasValue ? "scored" : "review_pending",
                caught, missed, 0, !explanation.HasValue, null, explanation.HasValue ? [explanation.Value] : null));
            db.Database.ExecuteSql($"""
                INSERT INTO Attempts (Id, OwnerId, StableId, Version, Kind, StartedAt, SubmittedAt,
                    Findings, FindingCount, KeyDigest, Score, Ordinal)
                VALUES ({id}, {actor}, {exercise}, 1, 0, {at}, {at}, '[]', 0, 'test', {score}, {ordinal})
                """);
            db.Database.ExecuteSql($"""
                INSERT INTO Reflections (AttemptId, MemberId, MissedCategory, Why, NextAction, SavedAt)
                VALUES ({id}, {actor}, {category}, 'private-note', 'repeat practice', {at})
                """);
        }

        Add(owner, "a", 1, 0, 0, 1, " Testing ", 0);
        Add(owner, "b", 1, 1, 1, 2, "Boundaries");
        var tied = progress.Read(owner);
        if (tied.RecommendedFocus != "Boundaries") throw new Exception("focus should prefer most recent tie");
        Add(owner, "a", 2, 24, 1, 0, "retry-only");
        Add(owner, "c", 1, 48, 1, 1, "testing");
        Add("another-analytics-owner", "c", 1, 72, 0, 1, "foreign");
        var summary = progress.Read(owner);
        var mistakes = progress.MistakeHistory(owner);
        if (summary.SampleSize != 3 || summary.ReflectionCount != 3 || summary.Attempts.Count != 4 ||
            summary.Attempts[0].ExplanationScore != 0 || summary.Attempts[1].ExplanationScore != null ||
            summary.DailyPractice.Count != 2 || summary.DailyPractice[0].CatchRate != 0.25m ||
            summary.DailyPractice[0].ChangeFromPreviousDay != null ||
            summary.DailyPractice[1].ChangeFromPreviousDay != 0.25m ||
            summary.DailyPractice[1].Date != new DateOnly(2026, 12, 12))
            throw new Exception("practice days must use first-attempt totals and actual observations");
        if (summary.CategoryBreakdown.Count != 2 || summary.CategoryBreakdown[0].Count != 2 ||
            !string.Equals(summary.RecommendedFocus, "testing", StringComparison.OrdinalIgnoreCase) ||
            !summary.CategoryBreakdown.SequenceEqual(mistakes.CategoryBreakdown) || mistakes.Items.Count != 4 ||
            mistakes.RecommendedFocus != summary.RecommendedFocus)
            throw new Exception("owner-specific reflection analytics or retry filtering failed");
        if (JsonSerializer.Serialize(new { summary, mistakes }).Contains("private-note"))
            throw new Exception("personal reflection reasoning exposed");
        Console.WriteLine("PASS owner analytics, first-attempt UTC trends, focus, pending grades and private reflections");
    }
}
