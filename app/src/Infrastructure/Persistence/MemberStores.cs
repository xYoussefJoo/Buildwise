using System.Security.Cryptography;
using System.Text;
using Buildwise.Application.Auth;
using Buildwise.Application.Placement;
using Buildwise.Application.Reflections;
using Buildwise.Infrastructure.Auth;
using Microsoft.EntityFrameworkCore;

namespace Buildwise.Infrastructure.Persistence;

internal sealed record MemberRow(string AddressDigest, string MemberId);
internal sealed record SessionRow(string TokenDigest, string MemberId, DateTimeOffset ExpiresAt);
internal sealed record ExposureRow(string AssignmentId, string MemberId, string FormId);

internal static class MemberStores
{
    public static void Configure(ModelBuilder model)
    {
        model.Entity<MemberRow>().ToTable("Members").HasKey(x => x.AddressDigest);
        model.Entity<MemberRow>().HasIndex(x => x.MemberId).IsUnique();
        model.Entity<SessionRow>().ToTable("Sessions").HasKey(x => x.TokenDigest);
        model.Entity<ReflectionDto>().ToTable("Reflections").HasKey(x => new { x.MemberId, x.AttemptId });
        model.Entity<ExposureRow>().ToTable("Exposures").HasKey(x => x.AssignmentId);
        model.Entity<ExposureRow>().HasIndex(x => x.MemberId);
        model.Entity<PlacementRow>().ToTable("Placements").HasKey(x => x.PlacementId);
    }

    public const string Sql = """
        CREATE TABLE Members (AddressDigest TEXT NOT NULL PRIMARY KEY, MemberId TEXT NOT NULL UNIQUE);
        CREATE TABLE Sessions (TokenDigest TEXT NOT NULL PRIMARY KEY, MemberId TEXT NOT NULL, ExpiresAt TEXT NOT NULL);
        CREATE TABLE Reflections (
            MemberId TEXT NOT NULL, AttemptId TEXT NOT NULL, MissedCategory TEXT NOT NULL,
            Why TEXT NOT NULL, NextAction TEXT NOT NULL, SavedAt TEXT NOT NULL,
            PRIMARY KEY (MemberId, AttemptId));
        CREATE TABLE Exposures (AssignmentId TEXT NOT NULL PRIMARY KEY, MemberId TEXT NOT NULL, FormId TEXT NOT NULL);
        CREATE INDEX IX_Exposures_MemberId ON Exposures(MemberId);
        """;

    public const string DropSql = """
        DROP TABLE Exposures;
        DROP TABLE Reflections;
        DROP TABLE Sessions;
        DROP TABLE Members;
        """;

    public static string Digest(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
}

public sealed class SqliteMemberDirectory(string path) : IMemberDirectory
{
    public string GetOrCreate(string email)
    {
        using var db = new BuildwiseDb(path);
        var digest = MemberStores.Digest(email);
        db.Database.ExecuteSqlInterpolated($"""
            INSERT INTO Members (AddressDigest, MemberId) VALUES ({digest}, {Guid.NewGuid().ToString("N")})
            ON CONFLICT(AddressDigest) DO NOTHING
            """);
        return db.Set<MemberRow>().Single(x => x.AddressDigest == digest).MemberId;
    }
}

public sealed class SqliteSessionStore(string path, TimeProvider? timeProvider = null) : ISessionStore
{
    private readonly TimeProvider clock = timeProvider ?? TimeProvider.System;

    public AuthSessionDto Issue(string memberId, string email)
    {
        using var db = new BuildwiseDb(path);
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var expiry = clock.GetUtcNow().AddHours(8);
        db.Add(new SessionRow(MemberStores.Digest(token), memberId, expiry));
        db.SaveChanges();
        return new AuthSessionDto(token, memberId, email, expiry);
    }

    public string? Resolve(string sessionId)
    {
        if (string.IsNullOrWhiteSpace(sessionId)) return null;
        using var db = new BuildwiseDb(path);
        var session = db.Set<SessionRow>().Find(MemberStores.Digest(sessionId));
        if (session == null) return null;
        if (session.ExpiresAt > clock.GetUtcNow()) return session.MemberId;
        Revoke(sessionId);
        return null;
    }

    public void Revoke(string sessionId)
    {
        if (string.IsNullOrWhiteSpace(sessionId)) return;
        using var db = new BuildwiseDb(path);
        var digest = MemberStores.Digest(sessionId);
        db.Set<SessionRow>().Where(x => x.TokenDigest == digest).ExecuteDelete();
    }
}

public sealed class SqliteReflectionStore(string path) : IReflectionStore
{
    public void Save(ReflectionDto reflection)
    {
        using var db = new BuildwiseDb(path);
        using var transaction = db.Database.BeginTransaction();
        var existing = db.Set<ReflectionDto>().Find(reflection.MemberId, reflection.AttemptId);
        if (existing == null) db.Add(reflection);
        else db.Entry(existing).CurrentValues.SetValues(reflection);
        db.SaveChanges();
        transaction.Commit();
    }

    public ReflectionDto? Get(string memberId, string attemptId)
    {
        using var db = new BuildwiseDb(path);
        return db.Set<ReflectionDto>().Find(memberId, attemptId);
    }
}

public sealed class SqlitePlacementAssignmentService(string path, IEnumerable<PlacementForm> forms) : IPlacementAssignmentService
{
    private readonly PlacementForm[] forms = forms.ToArray();

    public PlacementAssignment Assign(string memberId, string track, string level)
    {
        if (string.IsNullOrWhiteSpace(memberId)) throw new ArgumentException("Member is required.");
        var candidates = forms.Where(f => f.Track.Equals(track, StringComparison.OrdinalIgnoreCase)
            && f.Level.Equals(level, StringComparison.OrdinalIgnoreCase)).ToArray();
        if (candidates.Length == 0) throw new InvalidOperationException("No placement forms are available.");

        using var db = new BuildwiseDb(path);
        using var transaction = db.Database.BeginTransaction();
        var seen = db.Set<ExposureRow>().Where(x => x.MemberId == memberId).Select(x => x.FormId).ToList();
        var form = candidates.FirstOrDefault(f => !seen.Contains(f.FormId))
            ?? throw new InvalidOperationException("No unseen placement forms remain.");
        var assignment = new PlacementAssignment(Guid.NewGuid().ToString(), memberId, form.FormId, form.Track,
            form.Level, DateTimeOffset.UtcNow, "assigned");
        db.Add(new ExposureRow(assignment.AssignmentId, memberId, form.FormId));
        db.SaveChanges();
        transaction.Commit();
        return assignment;
    }
}
