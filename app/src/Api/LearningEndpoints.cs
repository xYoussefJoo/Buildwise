using Buildwise.Api.Auth;
using Buildwise.Application;
using Buildwise.Domain;
using Buildwise.Infrastructure;

internal static class LearningEndpoints
{
    private const string Title = "How Senior Engineers Review Code";
    private const string Slug = SyntheticLearnerContent.ModuleSlug;

    public static void MapLearningEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/v1/catalog", () => new
        {
            items = new[] { new
            {
                id = "CR", slug = "code-review", title = "Code Review",
                topics = new[] { "testing", "clean-code" },
                modules = new[] { new { slug = Slug, title = Title, status = "published", synthetic = true } }
            } },
            nextCursor = (string?)null, hasMore = false
        });
        app.MapGet("/api/v1/modules/{slug}", (string slug) => slug == Slug
            ? Results.Ok(new
            {
                slug, title = Title, synthetic = true, status = "published", estimatedMinutes = new[] { 15, 20 },
                prerequisites = new[] { "Read a small diff", "Understand HTTP requests, collections and sorting" },
                objectives = new[] { "State the intended behavior", "Explain one blocking defect", "Propose a reproducible regression test" },
                steps = new[]
                {
                    new Step("Infer intent", "What does the customer expect?",
                        "A 10% discount applies to orders of $100 or more.", "Order total → eligibility check → amount due"),
                    new Step("Trace behavior", "Predict the result when the implementation checks total > 100.",
                        "At exactly $100 the check fails, so the customer pays $100 instead of $90.", "$100 → false → $100"),
                    new Step("Prioritize risk", "Which comment should block the merge?",
                        "Overcharging eligible customers violates the requirement. Renaming a local variable is a suggestion.",
                        "Incorrect charge → block. Naming preference → suggest."),
                    new Step("Propose a test", "Which input distinguishes the current behavior from the requirement?",
                        "Check $99.99, $100 and $100.01. Assert that a $100 order costs $90 after discount.",
                        "Boundary input → expected charge → compare actual charge")
                },
                exampleComment = "Blocking. Exactly $100 qualifies for the discount, but this check overcharges the customer. Include equality and add a test asserting a $90 charge on a $100 order.",
                reflection = "What assumption did you make, and what will you check earlier next time?",
                practice = "/api/v1/exercises?type=dailyDiff"
            })
            : AccessProblem.Create(404, "not_found", "Module unavailable."));
        app.MapGet("/api/v1/exercises", Exercises);
    }

    private sealed record Step(string Title, string Prompt, string Explanation, string DiagramText);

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
