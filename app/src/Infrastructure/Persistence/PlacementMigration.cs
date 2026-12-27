using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Buildwise.Infrastructure.Persistence;

[DbContext(typeof(BuildwiseDb))]
[Migration("20261227000600_PlacementWorkspace")]
public sealed class PlacementMigration : Migration
{
    protected override void Up(MigrationBuilder migration) => migration.Sql("""
        CREATE TABLE Placements (
            PlacementId TEXT PRIMARY KEY NOT NULL, MemberId TEXT NOT NULL,
            FormId TEXT NOT NULL, Track TEXT NOT NULL, Level TEXT NOT NULL,
            AssignedAt TEXT NOT NULL, SubmittedAt TEXT, Draft TEXT NOT NULL, Caught INTEGER,
            UNIQUE(MemberId, FormId),
            CHECK ((SubmittedAt IS NULL AND Caught IS NULL) OR
                   (SubmittedAt IS NOT NULL AND Caught IS NOT NULL)));
        CREATE UNIQUE INDEX IX_Placements_Active ON Placements(MemberId, Track)
            WHERE SubmittedAt IS NULL;
        """);

    protected override void Down(MigrationBuilder migration) => migration.DropTable("Placements");
}
