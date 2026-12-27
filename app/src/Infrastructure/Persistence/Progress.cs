using System.Text.Json;
using Buildwise.Application;
using Buildwise.Application.Reflections;
using Buildwise.Domain;
using Microsoft.EntityFrameworkCore;

namespace Buildwise.Infrastructure.Persistence;

public sealed record PracticePointDto(string AttemptId, string ContentStableId, int ContentVersion, int AttemptOrdinal,
    DateTimeOffset SubmittedAt, int Caught, int Total, int FalseAlarms, bool HumanReviewPending, bool Reflected);
public sealed record PlacementPointDto(Guid PlacementId, string Track, string Stage, string Status,
    int? Caught, int Total, int? DesignScore);
public sealed record ProgressDto(int SampleSize, int ReflectionCount, int Caught, int Total, decimal? CatchRate,
    IReadOnlyList<PracticePointDto> Attempts, IReadOnlyList<PlacementPointDto> Placements, string NextAction);
public sealed record MistakeDto(string AttemptId, string Category, string NextAction, DateTimeOffset SavedAt);

public sealed class Progress(string path)
{
    private static IQueryable<AttemptRow> Practice(BuildwiseDb db, string owner) =>
        db.Set<AttemptRow>().Where(a => a.OwnerId == owner && a.Kind == ContentKind.DailyDiff &&
            a.SubmittedAt != null && a.Score != null);

    public ProgressDto Read(string owner)
    {
        using var db = new BuildwiseDb(path);
        // Select only the recorded score, never findings, drafts or free-text reflection fields.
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
                    score.Caught, score.Caught + score.Missed, score.FalseAlarms, score.HumanReviewPending, a.Reflected);
            })
            .OrderBy(a => a.SubmittedAt).ThenBy(a => a.AttemptId, StringComparer.Ordinal).ToArray();

        var firsts = attempts.Where(a => a.AttemptOrdinal == 1).ToArray();
        var caught = firsts.Sum(a => a.Caught);
        var total = firsts.Sum(a => a.Total);
        var placements = db.Set<PlacementRow>().Where(p => p.MemberId == owner)
            .Select(p => new { p.PlacementId, p.Track, p.AssignedAt, p.SubmittedAt, p.Caught })
            .AsEnumerable()
            .GroupBy(p => p.Track)
            .SelectMany(group => group.OrderBy(p => p.AssignedAt).Select((p, index) =>
                new PlacementPointDto(p.PlacementId, p.Track, index == 0 ? "baseline" : "retest",
                    p.SubmittedAt == null ? "assigned" : "pending_design_review", p.Caught, 3, null)))
            .ToArray();

        var next = placements.Any(p => p.Status == "assigned") ? "resume_placement" :
            db.Set<AttemptRow>().Any(a => a.OwnerId == owner && a.Kind == ContentKind.DailyDiff && a.SubmittedAt == null)
                ? "resume_draft" :
            attempts.Any(a => !a.Reflected) ? "reflect" :
            placements.Length == 0 ? "start_placement" :
            attempts.Length == 0 ? "start_lesson" : "practice";
        return new(firsts.Length, attempts.Count(a => a.Reflected), caught, total,
            total == 0 ? null : (decimal)caught / total, attempts, placements, next);
    }

    public IReadOnlyList<MistakeDto> Mistakes(string owner)
    {
        using var db = new BuildwiseDb(path);
        return Practice(db, owner)
            .Join(db.Set<ReflectionDto>().Where(r => r.MemberId == owner), a => a.Id, r => r.AttemptId,
                (a, r) => new MistakeDto(a.Id, r.MissedCategory, r.NextAction, r.SavedAt))
            .AsEnumerable().OrderByDescending(r => r.SavedAt).ToArray();
    }
}
