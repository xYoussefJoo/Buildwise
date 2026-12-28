using System.Text.Json;
using System.Text.Json.Serialization;
using Buildwise.Application;
using Buildwise.Application.Identity;
using Buildwise.Domain;
using Microsoft.EntityFrameworkCore;

namespace Buildwise.Infrastructure.Persistence;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record ReviewScore([property: JsonRequired] int Score, string Feedback, string Reason);
public sealed record ReviewReceipt(Guid Id, int Revision, string Status);
public sealed record ReviewItem(Guid Id, string Kind, string Title, IReadOnlyList<FindingRequest> Findings,
    string? DesignResponse, string Status);
public sealed class ReviewConflictException : Exception;

public sealed class ReviewService(string path, IPilotRoles roles)
{
    private bool IsAdmin(string actor) => roles.Role(actor) switch
    {
        "reviewer" => false,
        "admin" => true,
        _ => throw new UnauthorizedAccessException()
    };

    public IReadOnlyList<ReviewItem> List(string actor)
    {
        var admin = IsAdmin(actor);
        using var db = new BuildwiseDb(path);
        var items = new List<ReviewItem>();
        var practice = db.Set<AttemptRow>().AsNoTracking().Where(x =>
            x.Kind == ContentKind.DailyDiff && x.SubmittedAt != null && x.OwnerId != actor);
        foreach (var row in practice)
        {
            var id = Guid.Parse(row.Id);
            if (!admin && roles.ReviewerFor(id) != actor) continue;
            items.Add(new(id, "dailyDiff", row.StableId,
                JsonSerializer.Deserialize<FindingRequest[]>(row.Findings)!, null,
                JsonSerializer.Deserialize<ResultDto>(row.Score!)!.Status));
        }
        foreach (var row in db.Set<PlacementRow>().AsNoTracking().Where(x => x.SubmittedAt != null && x.MemberId != actor))
        {
            if (!admin && roles.ReviewerFor(row.PlacementId) != actor) continue;
            var draft = JsonSerializer.Deserialize<PlacementDraft>(row.Draft)!;
            items.Add(new(row.PlacementId, "placement", $"{row.Track} placement",
                draft.Findings, draft.DesignResponse, PlacementWorkspace.Status(row)));
        }
        return items.OrderBy(x => x.Status == "scored").ThenBy(x => x.Id).ToArray();
    }

    private sealed record LastScore(int Revision, string Actor, int Score, string Feedback, string Reason);

    public ReviewReceipt Grade(string actor, Guid id, ReviewScore input)
    {
        if (!IsAdmin(actor) && roles.ReviewerFor(id) != actor) throw new UnauthorizedAccessException();
        using var db = new BuildwiseDb(path);
        // Serialize competing grades before reading the latest revision.
        using var tx = db.Database.BeginTransaction();
        var attempt = db.Set<AttemptRow>().Find(id.ToString());
        var placement = attempt == null ? db.Set<PlacementRow>().Find(id) : null;
        if (placement == null && attempt == null) throw new KeyNotFoundException();
        if (actor == (attempt?.OwnerId ?? placement!.MemberId)) throw new UnauthorizedAccessException();
        if ((attempt?.SubmittedAt ?? placement?.SubmittedAt) == null ||
            attempt is { Kind: not ContentKind.DailyDiff }) throw new ReviewConflictException();
        if (input.Score < 0 || input.Score > (placement == null ? 2 : 10) ||
            string.IsNullOrWhiteSpace(input.Feedback) || input.Feedback.Length > 4000 ||
            string.IsNullOrWhiteSpace(input.Reason) || input.Reason.Length > 1000)
            throw new ArgumentException("Provide an in-range score, feedback and audit reason.");

        var previous = db.Database.SqlQuery<LastScore>($"""
            SELECT Revision, Actor, Score, Feedback, Reason FROM ReviewRevisions
            WHERE TargetId = {id} ORDER BY Revision DESC LIMIT 1
            """).SingleOrDefault();
        if (previous != null && previous.Actor == actor && previous.Score == input.Score &&
            previous.Feedback == input.Feedback && previous.Reason == input.Reason)
            return new(id, previous.Revision, "scored");

        var revision = (previous?.Revision ?? 0) + 1;
        var kind = placement == null ? "dailyDiff" : "placement";
        db.Database.ExecuteSql($"""
            INSERT INTO ReviewRevisions
                (TargetId, Revision, Kind, Actor, Score, Feedback, Reason, RecordedAt, RubricVersion, AlgorithmVersion)
            VALUES ({id}, {revision}, {kind}, {actor}, {input.Score}, {input.Feedback}, {input.Reason},
                {DateTimeOffset.UtcNow}, 'synthetic-v1', 'human-v1')
            """);
        if (attempt != null)
        {
            var original = JsonSerializer.Deserialize<ResultDto>(attempt.Score!)!;
            var final = original with { Status = "scored", HumanReviewPending = false,
                ExplanationScores = [input.Score], Feedback = input.Feedback };
            db.Entry(attempt).Property(x => x.Score).CurrentValue = JsonSerializer.Serialize(final);
        }
        else
        {
            db.Entry(placement!).CurrentValues.SetValues(new { DesignScore = input.Score, input.Feedback });
        }
        db.SaveChanges();
        tx.Commit();
        return new(id, revision, "scored");
    }
}
