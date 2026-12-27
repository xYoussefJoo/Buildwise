using Buildwise.Application;
using Buildwise.Application.Placement;
using System.Text.Json;

internal static class Projection
{
    public static void Check()
    {
        var content = JsonSerializer.SerializeToElement(new LearnerContentDto(
            "sample", 1, "DailyDiff", "ts", "junior", "sample", "Title", "Brief",
            [new LearnerFileDto("a.ts", "ts", "+ sample")], [5], "published"), JsonSerializerOptions.Web);
        Fields(content, "stableId", "version", "type", "track", "level", "moduleSlug", "title",
            "brief", "files", "estimatedMinutes", "status");
        Fields(content.GetProperty("files")[0], "path", "language", "diff");

        var attempt = JsonSerializer.SerializeToElement(new AttemptDto(
            Guid.Empty, "sample", 1, "DailyDiff", "draft", default, null, 1,
            [new FindingDto("0", "a.ts", 1, 1, "bug", "sample")]), JsonSerializerOptions.Web);
        Fields(attempt, "id", "contentStableId", "contentVersion", "kind", "status",
            "startedAt", "submittedAt", "attemptOrdinal", "findings", "revision");
        Fields(attempt.GetProperty("findings")[0], "findingId", "file", "fromLine", "toLine",
            "category", "explanation");

        Fields(JsonSerializer.SerializeToElement(new PlacementAssignment(
            "assignment", "member", "form", "ts", "junior", default, "assigned"), JsonSerializerOptions.Web),
            "assignmentId", "memberId", "formId", "track", "level", "assignedAt", "status");
        Fields(JsonSerializer.SerializeToElement(new ReflectionReceiptDto("attempt", default), JsonSerializerOptions.Web),
            "attemptId", "savedAt");
        Fields(JsonSerializer.SerializeToElement(new ResultDto(
            "review_pending", 1, 2, 3, true, null, null), JsonSerializerOptions.Web),
            "status", "caught", "missed", "falseAlarms", "humanReviewPending", "qualitativeScores", "explanationScores");
        Console.WriteLine("PASS learner DTO serialization allowlists");
    }

    private static void Fields(JsonElement value, params string[] allowed)
    {
        var names = value.EnumerateObject().Select(property => property.Name);
        if (!names.Order(StringComparer.Ordinal).SequenceEqual(allowed.Order(StringComparer.Ordinal)))
            throw new Exception($"Unexpected learner projection. Expected fields {string.Join(", ", allowed)}");
    }
}
