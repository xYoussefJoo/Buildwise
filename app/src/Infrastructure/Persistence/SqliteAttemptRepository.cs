using System.Text.Json;
using Buildwise.Application;
using Buildwise.Domain;
using Microsoft.EntityFrameworkCore;

namespace Buildwise.Infrastructure.Persistence;

internal sealed record AttemptRow(string Id, string OwnerId, string StableId, int Version, ContentKind Kind,
    DateTimeOffset StartedAt, DateTimeOffset? SubmittedAt, string Findings, int FindingCount,
    string? KeyDigest, string? Score);

public sealed class SqliteAttemptRepository(string path) : IAttemptStore
{
    public void Add(Attempt attempt)
    {
        using var db = new BuildwiseDb(path);
        db.Add(new AttemptRow(attempt.Id, attempt.OwnerId, attempt.ContentStableId, attempt.ContentVersion,
            attempt.Kind, attempt.StartedAt, null, JsonSerializer.Serialize(attempt.Findings),
            attempt.Findings.Count, null, null));
        db.SaveChanges();
    }

    public Attempt? Get(string id)
    {
        using var db = new BuildwiseDb(path);
        var row = db.Set<AttemptRow>().Find(id);
        if (row == null) return null;
        var content = new ContentVersion(row.StableId, row.Version, row.Kind, Track.TypeScript, Level.Junior);
        return Attempt.Restore(row.Id, row.OwnerId, content, row.StartedAt,
            JsonSerializer.Deserialize<FindingInput[]>(row.Findings)!, row.SubmittedAt);
    }

    public ResultDto? Result(string id)
    {
        using var db = new BuildwiseDb(path);
        var score = db.Set<AttemptRow>().Where(x => x.Id == id).Select(x => x.Score).SingleOrDefault();
        return score == null ? null : JsonSerializer.Deserialize<ResultDto>(score);
    }

    public bool TrySave(Attempt attempt, int priorCount, string? key, ResultDto? score)
    {
        using var db = new BuildwiseDb(path);
        // Findings are append-only. A submission freezes the entire row, including its replay data.
        var findings = JsonSerializer.Serialize(attempt.Findings);
        var digest = key == null ? null : MemberStores.Digest(key);
        var result = score == null ? null : JsonSerializer.Serialize(score);
        return db.Set<AttemptRow>()
            .Where(x => x.Id == attempt.Id && x.OwnerId == attempt.OwnerId &&
                x.SubmittedAt == null && x.FindingCount == priorCount)
            .ExecuteUpdate(update => update
                .SetProperty(x => x.Findings, findings)
                .SetProperty(x => x.FindingCount, attempt.Findings.Count)
                .SetProperty(x => x.SubmittedAt, attempt.SubmittedAt)
                .SetProperty(x => x.KeyDigest, digest)
                .SetProperty(x => x.Score, result)) == 1;
    }
}
