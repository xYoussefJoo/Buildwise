using System.Text.Json;
using Buildwise.Application;
using Buildwise.Application.Reflections;
using Buildwise.Domain;
using Microsoft.EntityFrameworkCore;

namespace Buildwise.Infrastructure.Persistence;

public sealed record PracticePointDto(string AttemptId, string ContentStableId, int ContentVersion, int AttemptOrdinal,
    DateTimeOffset SubmittedAt, int Caught, int Total, int FalseAlarms, bool HumanReviewPending, bool Reflected,
    decimal? ExplanationScore);
public sealed record PlacementPointDto(Guid PlacementId, string Track, string Stage, string Status,
    int? Caught, int Total, int? DesignScore);
public sealed record CategoryCountDto(string Category, int Count, DateTimeOffset LastReflectedAt);
public sealed record PracticeDayDto(DateOnly Date, int SampleSize, int Caught, int Total,
    decimal? CatchRate, decimal? ChangeFromPreviousDay);
public sealed record ProgressDto(int SampleSize, int ReflectionCount, int Caught, int Total, decimal? CatchRate,
    IReadOnlyList<PracticePointDto> Attempts, IReadOnlyList<PlacementPointDto> Placements, string NextAction,
    IReadOnlyList<PracticeDayDto> DailyPractice, IReadOnlyList<CategoryCountDto> CategoryBreakdown,
    string? RecommendedFocus);
public sealed record MistakeDto(string AttemptId, string Category, string NextAction, DateTimeOffset SavedAt);
public sealed record MistakeHistoryDto(IReadOnlyList<MistakeDto> Items,
    IReadOnlyList<CategoryCountDto> CategoryBreakdown, string? RecommendedFocus,
    string? NextCursor = null, bool HasMore = false);

public sealed class Progress(string path)
{
    private static IQueryable<AttemptRow> Practice(BuildwiseDb db, string owner) =>
        db.Set<AttemptRow>().Where(a => a.OwnerId == owner && a.Kind == ContentKind.DailyDiff &&
            a.SubmittedAt != null && a.Score != null);

    public ProgressDto Read(string owner)
    {
        using var db = new BuildwiseDb(path);
        // Exclude raw findings, placement responses and free-text reflection reasoning.
        var attempts = Practice(db, owner)
            .Select(a => new
            {
                a.Id, a.StableId, a.Version, a.Ordinal, a.SubmittedAt, a.Score,
                Reflected = db.Set<ReflectionDto>().Any(r => r.MemberId == owner && r.AttemptId == a.Id)
            })
            .AsEnumerable()
            .Select(a =>
            {
                var score = JsonSerializer.Deserialize<ResultDto>(a.Score!)!;
                return new PracticePointDto(a.Id, a.StableId, a.Version, a.Ordinal, a.SubmittedAt!.Value,
                    score.Caught, score.Caught + score.Missed, score.FalseAlarms, score.HumanReviewPending, a.Reflected,
                    !score.HumanReviewPending && score.ExplanationScores is [var grade] ? grade : null);
            })
            .OrderBy(a => a.SubmittedAt).ThenBy(a => a.AttemptId, StringComparer.Ordinal).ToArray();

        var firsts = attempts.Where(a => a.AttemptOrdinal == 1).ToArray();
        var caught = firsts.Sum(a => a.Caught);
        var total = firsts.Sum(a => a.Total);
        var placements = db.Set<PlacementRow>().Where(p => p.MemberId == owner)
            .Select(p => new { p.PlacementId, p.Track, p.AssignedAt, p.SubmittedAt, p.Caught, p.DesignScore })
            .AsEnumerable()
            .GroupBy(p => p.Track)
            .SelectMany(group => group.OrderBy(p => p.AssignedAt).Select((p, index) =>
                new PlacementPointDto(p.PlacementId, p.Track, index == 0 ? "baseline" : "retest",
                    p.SubmittedAt == null ? "assigned" : p.DesignScore.HasValue ? "scored" : "pending_design_review",
                    p.Caught, 3, p.DesignScore)))
            .ToArray();

        var next = placements.Any(p => p.Status == "assigned") ? "resume_placement" :
            db.Set<AttemptRow>().Any(a => a.OwnerId == owner && a.Kind == ContentKind.DailyDiff && a.SubmittedAt == null)
                ? "resume_draft" :
            attempts.Any(a => !a.Reflected) ? "reflect" :
            placements.Length == 0 ? "start_placement" :
            attempts.Length == 0 ? "start_lesson" : "practice";
        var categories = Categories(db, owner);
        return new(firsts.Length, firsts.Count(a => a.Reflected), caught, total,
            total == 0 ? null : (decimal)caught / total, attempts, placements, next,
            Daily(firsts), categories, categories.FirstOrDefault()?.Category);
    }

    private static PracticeDayDto[] Daily(IEnumerable<PracticePointDto> firsts)
    {
        // Inputs are chronological. Compare only observed practice days, leaving gaps empty.
        decimal? previous = null;
        var days = new List<PracticeDayDto>();
        foreach (var day in firsts.GroupBy(a => DateOnly.FromDateTime(a.SubmittedAt.UtcDateTime)))
        {
            var caught = day.Sum(a => a.Caught);
            var total = day.Sum(a => a.Total);
            decimal? rate = total == 0 ? null : (decimal)caught / total;
            days.Add(new(day.Key, day.Count(), caught, total, rate, rate - previous));
            previous = rate;
        }
        return days.ToArray();
    }

    // Categories are learner-reported areas of uncertainty, not inferred grading labels.
    private static CategoryCountDto[] Categories(BuildwiseDb db, string owner) =>
        Practice(db, owner).Where(a => a.Ordinal == 1)
            .Join(db.Set<ReflectionDto>().Where(r => r.MemberId == owner), a => a.Id, r => r.AttemptId,
                (_, r) => new { r.MissedCategory, r.SavedAt })
            .AsEnumerable()
            .GroupBy(r => r.MissedCategory.Trim(), StringComparer.OrdinalIgnoreCase)
            .Select(group => new CategoryCountDto(group.Key, group.Count(), group.Max(r => r.SavedAt)))
            .OrderByDescending(group => group.Count)
            .ThenByDescending(group => group.LastReflectedAt)
            .ThenBy(group => group.Category, StringComparer.OrdinalIgnoreCase)
            .ToArray();

    public MistakeHistoryDto MistakeHistory(string owner)
    {
        using var db = new BuildwiseDb(path);
        var items = Practice(db, owner)
            .Join(db.Set<ReflectionDto>().Where(r => r.MemberId == owner), a => a.Id, r => r.AttemptId,
                (a, r) => new MistakeDto(a.Id, r.MissedCategory, r.NextAction, r.SavedAt))
            .AsEnumerable().OrderByDescending(r => r.SavedAt).ToArray();
        var categories = Categories(db, owner);
        return new(items, categories, categories.FirstOrDefault()?.Category);
    }
}
