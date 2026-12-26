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
        MemberStores.Configure(model);
    }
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
