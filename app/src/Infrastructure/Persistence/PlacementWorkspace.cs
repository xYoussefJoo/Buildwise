using System.Security.Cryptography;
using System.Text.Json;
using Buildwise.Application;
using Buildwise.Application.Scoring;
using Microsoft.EntityFrameworkCore;

namespace Buildwise.Infrastructure.Persistence;

public sealed record PlacementDraft(IReadOnlyList<FindingRequest> Findings, string DesignResponse);
public sealed record PlacementWorkspaceDto(Guid PlacementId, string FormId, string Track, string Level,
    string Status, DateTimeOffset AssignedAt, string Brief, LearnerFileDto File,
    IReadOnlyList<FindingRequest> Findings, string DesignResponse);
public sealed record PlacementResultDto(Guid PlacementId, string Status, int Caught, int Total,
    int? DesignScore, string? Recommendation,
    [property: System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)]
    string? Feedback = null);
public sealed class PlacementUnavailableException : Exception;
public sealed class PlacementConflictException : Exception;

internal sealed record PlacementRow(Guid PlacementId, string MemberId, string FormId, string Track,
    string Level, DateTimeOffset AssignedAt, DateTimeOffset? SubmittedAt, string Draft, int? Caught,
    int? DesignScore = null, string? Feedback = null);

public sealed class PlacementWorkspace(string path, TimeProvider clock)
{
    public PlacementWorkspaceDto Start(string owner, string track, string level)
    {
        if (track is not ("ts" or "dotnet") || level is not ("junior" or "mid"))
            throw new ArgumentException("Unsupported track or level.");
        using var db = new BuildwiseDb(path);
        using var tx = db.Database.BeginTransaction();
        var history = db.Set<PlacementRow>().Where(p => p.MemberId == owner && p.Track == track).ToList();
        var active = history.SingleOrDefault(p => p.SubmittedAt == null);
        if (active != null) return Project(active);

        var now = clock.GetUtcNow();
        if (history.Any(p => p.SubmittedAt > now.AddDays(-28))) throw new PlacementUnavailableException();
        var forms = new[] { track + "-a", track + "-b" };
        var exposures = db.Set<ExposureRow>().Where(e => forms.Contains(e.FormId));
        var seen = exposures.Where(e => e.MemberId == owner).Select(e => e.FormId).ToList();
        var available = forms.Except(seen).ToArray();
        if (available.Length == 0) throw new PlacementUnavailableException();
        var counts = exposures.GroupBy(e => e.FormId).Select(g => new { Form = g.Key, Count = g.Count() })
            .ToDictionary(x => x.Form, x => x.Count);
        // Prefer the least-exposed form, randomizing ties under the same write transaction.
        var form = available.OrderBy(f => counts.GetValueOrDefault(f))
            .ThenBy(_ => RandomNumberGenerator.GetInt32(int.MaxValue)).First();
        var row = new PlacementRow(Guid.NewGuid(), owner, form, track, level, now, null,
            JsonSerializer.Serialize(new PlacementDraft([], "")), null);
        db.Add(row);
        db.Add(new ExposureRow(row.PlacementId.ToString(), owner, form));
        db.SaveChanges();
        tx.Commit();
        return Project(row);
    }

    public PlacementWorkspaceDto Get(string owner, Guid id)
    {
        using var db = new BuildwiseDb(path);
        return Project(Owned(db, owner, id));
    }

    public PlacementWorkspaceDto Save(string owner, Guid id, PlacementDraft input)
    {
        using var db = new BuildwiseDb(path);
        using var tx = db.Database.BeginTransaction();
        var row = Owned(db, owner, id);
        if (row.SubmittedAt != null) throw new PlacementConflictException();
        var file = Exercise(row).File;
        var lines = file.Diff.Count(c => c == '\n') + 1;
        if (input.DesignResponse is null or { Length: > 4000 } || input.Findings is null or { Count: > 20 } ||
            input.Findings.Any(f => f == null || f.File != file.Path || f.FromLine < 1 ||
                f.ToLine < f.FromLine || f.ToLine > lines || f.Category != "correctness" ||
                string.IsNullOrWhiteSpace(f.Explanation) || f.Explanation.Length > 4000))
            throw new ArgumentException("Invalid placement draft.");
        var updated = row with { Draft = JsonSerializer.Serialize(input) };
        db.Entry(row).CurrentValues.SetValues(updated);
        db.SaveChanges();
        tx.Commit();
        return Project(updated);
    }

    public PlacementResultDto Submit(string owner, Guid id)
    {
        using var db = new BuildwiseDb(path);
        using var tx = db.Database.BeginTransaction();
        var row = Owned(db, owner, id);
        if (row.SubmittedAt != null) return Result(row);
        var draft = ReadDraft(row);
        if (string.IsNullOrWhiteSpace(draft.DesignResponse))
            throw new ArgumentException("Provide a design response before submitting.");
        var file = Exercise(row).File.Path;
        var reserve = row.FormId.EndsWith("-a", StringComparison.Ordinal);
        var boundary = reserve ? 3 : 4;
        var balance = reserve ? 5 : 6;
        ExpectedFinding[] expected = [new(file, 2, 2, "correctness", "quantity"),
            new(file, boundary, boundary, "correctness", "boundary"),
            new(file, balance, balance, "correctness", "balance")];
        var findings = draft.Findings.Select(f => new SubmittedFinding(f.File, f.FromLine, f.ToLine, f.Category)).ToArray();
        var score = new DeterministicFindingScorer().Score(expected, findings);
        var submitted = row with { SubmittedAt = clock.GetUtcNow(), Caught = score.CaughtCount };
        db.Entry(row).CurrentValues.SetValues(submitted);
        db.SaveChanges();
        tx.Commit();
        return Result(submitted);
    }

    public PlacementResultDto Result(string owner, Guid id)
    {
        using var db = new BuildwiseDb(path);
        return Result(Owned(db, owner, id));
    }

    private static PlacementResultDto Result(PlacementRow row)
    {
        var caught = row.Caught ?? throw new PlacementConflictException();
        var recommendation = row.DesignScore is null ? null :
            caught >= 2 && row.DesignScore >= 6 ? "mid" : "junior";
        return new(row.PlacementId, Status(row), caught, 3, row.DesignScore, recommendation, row.Feedback);
    }

    internal static string Status(PlacementRow row) => row.SubmittedAt == null ? "assigned" :
        row.DesignScore == null ? "pending_design_review" : "scored";

    private static PlacementRow Owned(BuildwiseDb db, string owner, Guid id)
    {
        var row = db.Set<PlacementRow>().Find(id) ?? throw new KeyNotFoundException();
        return row.MemberId == owner ? row : throw new UnauthorizedAccessException();
    }

    private static PlacementDraft ReadDraft(PlacementRow row) =>
        JsonSerializer.Deserialize<PlacementDraft>(row.Draft)!;

    private static PlacementWorkspaceDto Project(PlacementRow row)
    {
        var draft = ReadDraft(row);
        var (brief, file) = Exercise(row);
        return new(row.PlacementId, row.FormId, row.Track, row.Level,
            Status(row),
            row.AssignedAt, brief, file, draft.Findings, draft.DesignResponse);
    }

    private static (string Brief, LearnerFileDto File) Exercise(PlacementRow row)
    {
        var ts = row.Track == "ts";
        var reserve = row.FormId.EndsWith("-a", StringComparison.Ordinal);
        var name = reserve ? "reserve" : "restock";
        var signature = ts ? $"function {name}(stock: number, count: number): number"
            : $"static int {name}(int stock, int count)";
        var brief = (reserve
            ? "Reserve a positive quantity up to the available stock and return the remaining stock."
            : "Restock a positive quantity up to a total capacity of 100 and return the new stock.") +
            " Return -1 for invalid requests. Report correctness findings using category correctness." +
            " Explain how to prevent lost updates when two requests change the same stock. Work without AI.";
        var declaration = ts ? "const" : "int";
        var body = reserve
            ? $"+  if (count < 0) return -1;\n+  if (count >= stock) return -1;\n+  {declaration} reserved = count;\n+  return stock + reserved;"
            : $"+  if (count == 0) return -1;\n+  {declaration} space = 100 - stock;\n+  if (count >= space) return -1;\n+  {declaration} received = count;\n+  return stock - received;";
        return (brief, new LearnerFileDto(ts ? "products.ts" : "Products.cs", ts ? "ts" : "csharp",
            "+" + signature + " {\n" + body + "\n+}"));
    }
}
