using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Buildwise.Infrastructure.Persistence;

public sealed class BuildwiseDb(string path) : DbContext
{
    protected override void OnConfiguring(DbContextOptionsBuilder options) =>
        options.UseSqlite(new SqliteConnectionStringBuilder { DataSource = path, Pooling = false }.ToString());

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<AttemptRow>().ToTable("Attempts").HasKey(x => x.Id);
        model.Entity<ModuleLessonCompletionRow>().ToTable("ModuleLessonCompletions")
            .HasKey(x => new { x.MemberId, x.ModuleSlug, x.Version, x.LessonId });
        MemberStores.Configure(model);
    }
}

[DbContext(typeof(BuildwiseDb))]
[Migration("20261228001300_PasswordCredentials")]
public sealed class PasswordCredentialsMigration : Migration
{
    protected override void Up(MigrationBuilder migration) => migration.Sql("""
        CREATE TABLE PasswordCredentials (
            EmailDigest TEXT NOT NULL PRIMARY KEY,
            MemberId TEXT NOT NULL UNIQUE,
            PasswordHash TEXT NOT NULL,
            CreatedAt TEXT NOT NULL
        );
        """);

    protected override void Down(MigrationBuilder migration) => migration.DropTable("PasswordCredentials");
}

[DbContext(typeof(BuildwiseDb))]
[Migration("20261228001200_ModuleLessonProgress")]
public sealed class ModuleLessonProgressMigration : Migration
{
    protected override void Up(MigrationBuilder migration) => migration.Sql("""
        CREATE TABLE ModuleLessonCompletions (
            MemberId TEXT NOT NULL,
            ModuleSlug TEXT NOT NULL,
            Version INTEGER NOT NULL CHECK (Version > 0),
            LessonId TEXT NOT NULL,
            PRIMARY KEY (MemberId, ModuleSlug, Version, LessonId)
        );
        """);

    protected override void Down(MigrationBuilder migration) => migration.DropTable("ModuleLessonCompletions");
}

[DbContext(typeof(BuildwiseDb))]
[Migration("20261227000300_AttemptRevisions")]
public sealed class AttemptRevisions : Migration
{
    protected override void Up(MigrationBuilder migration) => migration.Sql("""
        ALTER TABLE Attempts ADD COLUMN Revision INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE Attempts ADD COLUMN Ordinal INTEGER NOT NULL DEFAULT 1;
        WITH ranked AS (
            SELECT Id, ROW_NUMBER() OVER (
                PARTITION BY OwnerId, StableId, Version ORDER BY StartedAt, Id
            ) AS position FROM Attempts
        )
        UPDATE Attempts SET Ordinal = (SELECT position FROM ranked WHERE ranked.Id = Attempts.Id);
        CREATE UNIQUE INDEX IX_AttemptOrdinal ON Attempts(OwnerId, StableId, Version, Ordinal);
        """);

    protected override void Down(MigrationBuilder migration) => migration.Sql("""
        DROP INDEX IX_AttemptOrdinal;
        ALTER TABLE Attempts DROP COLUMN Ordinal;
        ALTER TABLE Attempts DROP COLUMN Revision;
        """);
}

[DbContext(typeof(BuildwiseDb))]
[Migration("20261226000100_InitialSlice")]
public sealed class InitialSlice : Migration
{
    protected override void Up(MigrationBuilder migration)
    {
        migration.Sql(MemberStores.Sql);
        migration.Sql("""
            CREATE TABLE Attempts (
                Id TEXT NOT NULL PRIMARY KEY, OwnerId TEXT NOT NULL,
                StableId TEXT NOT NULL, Version INTEGER NOT NULL, Kind INTEGER NOT NULL,
                StartedAt TEXT NOT NULL, SubmittedAt TEXT,
                Findings TEXT NOT NULL, FindingCount INTEGER NOT NULL,
                KeyDigest TEXT, Score TEXT,
                CHECK ((SubmittedAt IS NULL AND KeyDigest IS NULL AND Score IS NULL)
                    OR (SubmittedAt IS NOT NULL AND KeyDigest IS NOT NULL AND Score IS NOT NULL))
            );
            """);
    }

    protected override void Down(MigrationBuilder migration)
    {
        migration.DropTable("Attempts");
        migration.Sql(MemberStores.DropSql);
    }
}
