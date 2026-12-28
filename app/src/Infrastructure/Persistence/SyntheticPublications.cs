using Buildwise.Application;
using Buildwise.Domain;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Buildwise.Infrastructure.Persistence;

[DbContext(typeof(BuildwiseDb))]
[Migration("20261227001200_SyntheticPublications")]
public sealed class PublicationMigration : Migration
{
    protected override void Up(MigrationBuilder migration) => migration.Sql("""
        CREATE TABLE PublicationEvents (
            Id INTEGER PRIMARY KEY, StableId TEXT NOT NULL, Version INTEGER NOT NULL,
            Actor TEXT NOT NULL, Action TEXT NOT NULL, Status TEXT NOT NULL, RecordedAt TEXT NOT NULL);
        CREATE INDEX IX_PublicationPin ON PublicationEvents(StableId, Version, Id);
        """);

    protected override void Down(MigrationBuilder migration) =>
        migration.Sql("DROP TABLE PublicationEvents;");
}

public sealed record PublicationDto(string StableId, int Version, string Title, string Status);
public sealed class PublicationConflictException : Exception;

// The source owns immutable, allowlisted fixtures. Only visibility changes are persisted.
public sealed class SyntheticPublications(string path) : ILearnerContentProvider
{
    private readonly SyntheticLearnerContent source = new();
    private static readonly string[] Inventory = [.. SyntheticLearnerContent.PracticeIds,
        .. SyntheticLearnerContent.Challenges().Select(challenge => challenge.StableId), "sample"];

    public LearnerContent? Resolve(string stableId, int version, ContentKind kind)
    {
        var content = source.Resolve(stableId, version, kind);
        if (content is null) return null;
        using var db = new BuildwiseDb(path);
        var status = Status(db, stableId, version);
        return content with { Projection = content.Projection with { Status = status } };
    }

    public IReadOnlyList<PublicationDto> List()
    {
        using var db = new BuildwiseDb(path);
        return Inventory.Select(id => Describe(id, Status(db, id, 1))).ToArray();
    }

    public PublicationDto Change(string actor, string stableId, string action)
    {
        if (!Inventory.Contains(stableId)) throw new KeyNotFoundException();
        using var db = new BuildwiseDb(path);
        using var transaction = db.Database.BeginTransaction();
        var status = (Status(db, stableId, 1), action) switch
        {
            ("published", "unpublish") => "unpublished",
            ("unpublished", "import") => "draft",
            ("draft", "approve") => "approved",
            ("approved", "publish") => "published",
            _ => throw new PublicationConflictException()
        };
        var item = Describe(stableId, status);
        db.Database.ExecuteSql($"""
            INSERT INTO PublicationEvents(StableId, Version, Actor, Action, Status, RecordedAt)
            VALUES ({stableId}, {item.Version}, {actor}, {action}, {status}, {DateTimeOffset.UtcNow})
            """);
        transaction.Commit();
        return item;
    }

    private PublicationDto Describe(string id, string status)
    {
        var content = source.Resolve(id, 1, ContentKind.DailyDiff) ?? throw new KeyNotFoundException();
        return new(id, content.Pin.Version, content.Projection.Title, status);
    }

    private static string Status(BuildwiseDb db, string stableId, int version)
    {
        var status = db.Database.SqlQuery<string>($"""
            SELECT Status AS Value FROM PublicationEvents
            WHERE StableId = {stableId} AND Version = {version} ORDER BY Id DESC LIMIT 1
            """).SingleOrDefault();
        // Only the original synthetic v1 pins were published before this migration.
        return status ?? (version == 1 && Inventory.Contains(stableId) ? "published" : "draft");
    }
}
