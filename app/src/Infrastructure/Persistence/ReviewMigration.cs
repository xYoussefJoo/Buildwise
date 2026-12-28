using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Buildwise.Infrastructure.Persistence;

[DbContext(typeof(BuildwiseDb))]
[Migration("20261227001100_HumanReviews")]
public sealed class ReviewMigration : Migration
{
    protected override void Up(MigrationBuilder migration) => migration.Sql("""
        ALTER TABLE Placements ADD COLUMN DesignScore INTEGER CHECK(DesignScore BETWEEN 0 AND 10);
        ALTER TABLE Placements ADD COLUMN Feedback TEXT;
        CREATE TABLE ReviewRevisions (
            TargetId TEXT NOT NULL, Revision INTEGER NOT NULL, Kind TEXT NOT NULL, Actor TEXT NOT NULL,
            Score INTEGER NOT NULL, Feedback TEXT NOT NULL, Reason TEXT NOT NULL, RecordedAt TEXT NOT NULL,
            RubricVersion TEXT NOT NULL, AlgorithmVersion TEXT NOT NULL,
            PRIMARY KEY(TargetId, Revision));
        """);

    protected override void Down(MigrationBuilder migration) => migration.Sql("""
        DROP TABLE ReviewRevisions;
        ALTER TABLE Placements DROP COLUMN Feedback;
        ALTER TABLE Placements DROP COLUMN DesignScore;
        """);
}
