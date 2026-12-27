using Buildwise.Application;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Buildwise.Infrastructure.Persistence;

[DbContext(typeof(BuildwiseDb))]
[Migration("20261227000500_Onboarding")]
public sealed class OnboardingMigration : Migration
{
    protected override void Up(MigrationBuilder migration) => migration.Sql("""
        CREATE TABLE Preferences (MemberId TEXT PRIMARY KEY NOT NULL, Track TEXT, Level TEXT, Goal TEXT);
        CREATE TABLE ConsentEvents (
            Id INTEGER PRIMARY KEY, MemberId TEXT NOT NULL, Purpose TEXT NOT NULL,
            PolicyVersion TEXT NOT NULL, Granted INTEGER NOT NULL, RecordedAt TEXT NOT NULL);
        CREATE INDEX IX_ConsentEvents_Owner ON ConsentEvents(MemberId, PolicyVersion, Purpose, Id);
        """);

    protected override void Down(MigrationBuilder migration) => migration.Sql("""
        DROP TABLE ConsentEvents;
        DROP TABLE Preferences;
        """);
}

public sealed class SqliteOnboarding(string path) : IOnboarding
{
    private const string CurrentVersion = "v1";

    public MemberProfileDto Read(string owner)
    {
        using var db = new BuildwiseDb(path);
        var profile = db.Database.SqlQuery<UpdatePreferences>($"""
            SELECT Track, Level, Goal FROM Preferences WHERE MemberId = {owner}
            """).SingleOrDefault();
        var consents = db.Database.SqlQuery<ConsentDto>($"""
            SELECT Purpose, PolicyVersion, Granted FROM ConsentEvents
            WHERE Id IN (SELECT MAX(Id) FROM ConsentEvents
                WHERE MemberId = {owner} AND PolicyVersion = {CurrentVersion} GROUP BY Purpose)
            ORDER BY Purpose
            """).ToList();
        // Completing onboarding requires a decision for both purposes, never opt-in.
        var ready = profile is { Track: not null, Level: not null } && consents.Count == 2;
        return new("member", profile?.Track, profile?.Level, profile?.Goal, consents,
            ready ? "active" : "onboarding", false);
    }

    public void Update(string owner, UpdatePreferences change)
    {
        if (change is { Track: null, Level: null, Goal: null } ||
            change.Track is not (null or "ts" or "dotnet") ||
            change.Level is not (null or "junior" or "mid") ||
            change.Goal?.Trim().Length is 0 or > 240)
            throw new ArgumentException("Provide a supported track, level or goal of 1 to 240 characters.");
        using var db = new BuildwiseDb(path);
        db.Database.ExecuteSqlInterpolated($"""
            INSERT INTO Preferences (MemberId, Track, Level, Goal)
            VALUES ({owner}, {change.Track}, {change.Level}, {change.Goal?.Trim()})
            ON CONFLICT(MemberId) DO UPDATE SET
                Track = COALESCE(excluded.Track, Track),
                Level = COALESCE(excluded.Level, Level),
                Goal = COALESCE(excluded.Goal, Goal)
            """);
    }

    public void Record(string owner, RecordConsent decision)
    {
        if (decision.Purpose is not ("contentReuse" or "claudeScoring") || decision.PolicyVersion != CurrentVersion)
            throw new ArgumentException("Unsupported purpose or policy version.");
        using var db = new BuildwiseDb(path);
        db.Database.ExecuteSqlInterpolated($"""
            INSERT INTO ConsentEvents (MemberId, Purpose, PolicyVersion, Granted, RecordedAt)
            VALUES ({owner}, {decision.Purpose}, {decision.PolicyVersion}, {decision.Granted}, {DateTimeOffset.UtcNow})
            """);
    }
}
