using System.Text.Json;
using Buildwise.Application;
using Buildwise.Domain;
using Microsoft.EntityFrameworkCore;

namespace Buildwise.Infrastructure.Persistence;

internal sealed record AttemptRow(string Id, string OwnerId, string StableId, int Version, ContentKind Kind,
    DateTimeOffset StartedAt, DateTimeOffset? SubmittedAt, string Findings, int FindingCount,
    string? KeyDigest, string? Score, int Revision, int Ordinal);

public sealed class SqliteAttemptRepository(string path) : IAttemptStore, IDraftQueries
{
    private sealed record DraftRow(string Id, string StableId, int Version, ContentKind Kind, DateTimeOffset StartedAt);

    public IReadOnlyList<DraftSummaryDto> ListDrafts(string ownerId, DraftPosition? after, int limit)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(limit);
        using var db = new BuildwiseDb(path);
        // SQLite stores app-generated UTC timestamps as sortable text. Avoid julianday rounding
        // and EF's unsupported DateTimeOffset ordering. Never load the stored findings JSON.
        var time = after?.StartedAt.ToUniversalTime() ?? DateTimeOffset.MinValue;
        var id = after?.Id.ToString() ?? "";
        return db.Database.SqlQuery<DraftRow>($"""
            SELECT Id, StableId, Version, Kind, StartedAt
            FROM Attempts
            WHERE OwnerId = {ownerId} AND SubmittedAt IS NULL
              AND ({after == null} OR StartedAt < {time} OR (StartedAt = {time} AND Id > {id}))
            ORDER BY StartedAt DESC, Id ASC
            LIMIT {limit}
            """)
            .AsEnumerable()
            .Select(row => new DraftSummaryDto(Guid.Parse(row.Id), row.StableId, row.Version,
                row.Kind.ToString(), "draft", row.StartedAt))
            .ToArray();
    }

    public void Add(Attempt attempt)
    {
        using var db = new BuildwiseDb(path);
        using var transaction = db.Database.BeginTransaction();
        var prior = db.Set<AttemptRow>().Count(x => x.OwnerId == attempt.OwnerId &&
            x.StableId == attempt.ContentStableId && x.Version == attempt.ContentVersion);
        attempt.SetOrdinal(prior + 1);
        db.Add(new AttemptRow(attempt.Id, attempt.OwnerId, attempt.ContentStableId, attempt.ContentVersion,
            attempt.Kind, attempt.StartedAt, null, JsonSerializer.Serialize(attempt.Findings),
            attempt.Findings.Count, null, null, attempt.Revision, attempt.Ordinal));
        db.SaveChanges();
        transaction.Commit();
    }

    public Attempt? Get(string id)
    {
        using var db = new BuildwiseDb(path);
        var row = db.Set<AttemptRow>().Find(id);
        if (row == null) return null;
        var content = new ContentVersion(row.StableId, row.Version, row.Kind, Track.TypeScript, Level.Junior);
        return Attempt.Restore(row.Id, row.OwnerId, content, row.StartedAt,
            JsonSerializer.Deserialize<FindingInput[]>(row.Findings)!, row.SubmittedAt, row.Revision, row.Ordinal);
    }

    public ResultDto? Result(string id)
    {
        using var db = new BuildwiseDb(path);
        var score = db.Set<AttemptRow>().Where(x => x.Id == id).Select(x => x.Score).SingleOrDefault();
        return score == null ? null : JsonSerializer.Deserialize<ResultDto>(score);
    }

    public bool TrySave(Attempt attempt, int priorRevision, string? key, ResultDto? score)
    {
        using var db = new BuildwiseDb(path);
        // Revision changes even when a replacement has the same number of findings.
        var findings = JsonSerializer.Serialize(attempt.Findings);
        var digest = key == null ? null : MemberStores.Digest(key);
        var result = score == null ? null : JsonSerializer.Serialize(score);
        return db.Set<AttemptRow>()
            .Where(x => x.Id == attempt.Id && x.OwnerId == attempt.OwnerId &&
                x.SubmittedAt == null && x.Revision == priorRevision)
            .ExecuteUpdate(update => update
                .SetProperty(x => x.Revision, attempt.Revision)
                .SetProperty(x => x.Findings, findings)
                .SetProperty(x => x.FindingCount, attempt.Findings.Count)
                .SetProperty(x => x.SubmittedAt, attempt.SubmittedAt)
                .SetProperty(x => x.KeyDigest, digest)
                .SetProperty(x => x.Score, result)) == 1;
    }
}
