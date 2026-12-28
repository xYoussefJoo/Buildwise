using Buildwise.Api.Auth;
using Buildwise.Application;
using Buildwise.Domain;
using Buildwise.Infrastructure;
using Buildwise.Application.Identity;

internal static class LearningEndpoints
{
    public static void MapLearningEndpoints(this IEndpointRouteBuilder app, string databasePath)
    {
        app.MapGet("/api/v1/catalog", (IPublishedModuleProvider modules) => new
        {
            items = new[] { new
            {
                id = "CR", slug = "code-review", title = "Code Review",
                topics = new[] { "testing", "clean-code" },
                modules = modules.Published().Select(module => new
                {
                    slug = module.ModuleSlug, title = module.Title, status = module.Status,
                    synthetic = module.Synthetic, version = module.Version
                }).ToArray()
            } },
            nextCursor = (string?)null, hasMore = false
        });
        app.MapGet("/api/v1/modules/{slug}", (string slug, IPublishedModuleProvider modules) =>
            modules.Current(slug) is { } published
                ? Results.Content(published.Json, "application/json")
                : AccessProblem.Create(404, "not_found", "Module unavailable."));
        app.MapGet("/api/v1/modules/{slug}/progress", (string slug, HttpRequest request,
            IPublishedModuleProvider modules, IModuleProgressStore progress, ICurrentMember member) =>
        {
            if (!int.TryParse(request.Query["version"], out var version) || version < 1)
                return AccessProblem.Create(400, "invalid_request", "A positive module version is required.");
            var published = modules.Get(slug, version);
            if (published is null || published.LessonIds.Count == 0)
                return AccessProblem.Create(404, "not_found", "Module version unavailable.");
            request.HttpContext.Response.Headers.CacheControl = "no-store";
            return Results.Ok(progress.Get(member.MemberId, published));
        });
        app.MapPut("/api/v1/modules/{slug}/lessons/{lessonId}/completion", (string slug, string lessonId,
            ModuleLessonCompletionRequest request, IPublishedModuleProvider modules, IModuleProgressStore progress,
            ICurrentMember member) =>
        {
            var published = modules.Get(slug, request.Version);
            if (published is null) return AccessProblem.Create(404, "not_found", "Module version unavailable.");
            try { return Results.Ok(progress.Set(member.MemberId, published, lessonId, request.Completed)); }
            catch (ArgumentException) { return AccessProblem.Create(404, "not_found", "Lesson unavailable."); }
        });
        app.MapGet("/api/v1/exercises", Exercises);
    }

    private sealed record ModuleLessonCompletionRequest(int Version, bool Completed);

    private static IResult Exercises(HttpRequest request, ILearnerContentProvider provider)
    {
        var query = request.Query;
        foreach (var (key, value) in query)
        {
            var valid = key switch
            {
                "track" => value.ToString() is "ts" or "dotnet",
                "level" => value.ToString() is "junior" or "mid",
                "type" => value.ToString() == "dailyDiff",
                _ => false
            };
            if (!valid) return AccessProblem.Create(400, "invalid_request", "Unsupported exercise filter.");
        }

        var items = SyntheticLearnerContent.PracticeIds
            .Select(id => provider.Resolve(id, 1, ContentKind.DailyDiff)?.Projection)
            .OfType<LearnerContentDto>()
            .Where(x => x.Status == "published" &&
                (!query.ContainsKey("track") || x.Track == query["track"]) &&
                (!query.ContainsKey("level") || x.Level == query["level"]))
            .Select(x => new { x.StableId, x.Version, x.Type, x.Track, x.Level, x.ModuleSlug, x.Title,
                x.EstimatedMinutes, x.Status, synthetic = true }).ToArray();
        return Results.Ok(new { items, nextCursor = (string?)null, hasMore = false });
    }
}
