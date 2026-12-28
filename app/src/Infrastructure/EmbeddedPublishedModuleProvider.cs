using System.Reflection;
using System.Text.Json;
using Buildwise.Application;

namespace Buildwise.Infrastructure;

/// <summary>Validated, immutable registry for the small set of embedded synthetic modules.</summary>
public sealed class EmbeddedPublishedModuleProvider : IPublishedModuleProvider
{
    private readonly IReadOnlyDictionary<(string Slug, int Version), PublishedModule> versions;

    public EmbeddedPublishedModuleProvider() : this([ReadCleanCode(), ReadLegacyReview()]) { }

    // Exposed for focused registry tests and test-only historical versions.
    public EmbeddedPublishedModuleProvider(IReadOnlyCollection<PublishedModule> modules)
    {
        ArgumentNullException.ThrowIfNull(modules);
        var registry = new Dictionary<(string Slug, int Version), PublishedModule>();
        foreach (var module in modules)
        {
            Validate(module);
            if (!registry.TryAdd((module.ModuleSlug, module.Version), module))
                throw new InvalidOperationException("Duplicate module slug and version.");
        }
        versions = registry;
    }

    public PublishedModule? Current(string moduleSlug) => versions.Values
        .Where(module => module.Status == "published" &&
            string.Equals(module.ModuleSlug, moduleSlug, StringComparison.Ordinal))
        .OrderByDescending(module => module.Version)
        .FirstOrDefault();

    public PublishedModule? Get(string moduleSlug, int version) =>
        version > 0 && versions.TryGetValue((moduleSlug, version), out var module) && module.Status == "published"
            ? module : null;

    public IReadOnlyList<PublishedModule> Published() => versions.Values
        .Where(module => module.Status == "published")
        .GroupBy(module => module.ModuleSlug, StringComparer.Ordinal)
        .Select(group => group.MaxBy(module => module.Version)!)
        .OrderBy(module => module.ModuleSlug, StringComparer.Ordinal)
        .ToArray();

    public IReadOnlyList<PublishedModule> PublishedVersions() => versions.Values
        .Where(module => module.Status == "published")
        .OrderBy(module => module.ModuleSlug, StringComparer.Ordinal)
        .ThenBy(module => module.Version)
        .ToArray();

    private static PublishedModule ReadCleanCode()
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("Buildwise.CleanCode.module.json")
            ?? throw new InvalidOperationException("The published Clean Code module resource is missing.");
        using var reader = new StreamReader(stream);
        var json = reader.ReadToEnd();
        using var document = JsonDocument.Parse(json);
        var root = document.RootElement;
        var lessonIds = root.GetProperty("lessons").EnumerateArray()
            .Select(lesson => lesson.GetProperty("lessonId").GetString() ?? "")
            .ToHashSet(StringComparer.Ordinal);
        if (lessonIds.Count != root.GetProperty("lessons").GetArrayLength())
            throw new InvalidOperationException("Published module lesson metadata is invalid.");
        return new(root.GetProperty("moduleSlug").GetString()!, root.GetProperty("version").GetInt32(),
            root.GetProperty("title").GetString()!, "published", true, json, lessonIds);
    }

    private static PublishedModule ReadLegacyReview()
    {
        var slug = SyntheticLearnerContent.ModuleSlug;
        const string title = "How Senior Engineers Review Code";
        var steps = new[]
        {
            new { title = "Infer intent", prompt = "What does the customer expect?", explanation = "A 10% discount applies to orders of $100 or more.", diagramText = "Order total → eligibility check → amount due" },
            new { title = "Trace behavior", prompt = "Predict the result when the implementation checks total > 100.", explanation = "At exactly $100 the check fails, so the customer pays $100 instead of $90.", diagramText = "$100 → false → $100" },
            new { title = "Prioritize risk", prompt = "Which comment should block the merge?", explanation = "Overcharging eligible customers violates the requirement. Renaming a local variable is a suggestion.", diagramText = "Incorrect charge → block. Naming preference → suggest." },
            new { title = "Propose a test", prompt = "Which input distinguishes the current behavior from the requirement?", explanation = "Check $99.99, $100 and $100.01. Assert that a $100 order costs $90 after discount.", diagramText = "Boundary input → expected charge → compare actual charge" }
        };
        var json = JsonSerializer.Serialize(new
        {
            slug, title, synthetic = true, status = "published", estimatedMinutes = new[] { 15, 20 },
            prerequisites = new[] { "Read a small diff", "Understand HTTP requests, collections and sorting" },
            objectives = new[] { "State the intended behavior", "Explain one blocking defect", "Propose a reproducible regression test" },
            steps,
            exampleComment = "Blocking. Exactly $100 qualifies for the discount, but this check overcharges the customer. Include equality and add a test asserting a $90 charge on a $100 order.",
            reflection = "What assumption did you make, and what will you check earlier next time?",
            practice = "/api/v1/exercises?type=dailyDiff"
        }, new JsonSerializerOptions(JsonSerializerDefaults.Web));
        return new(slug, 1, title, "published", true, json, new HashSet<string>(StringComparer.Ordinal));
    }

    private static void Validate(PublishedModule module)
    {
        if (module is null || string.IsNullOrWhiteSpace(module.ModuleSlug) ||
            module.ModuleSlug.Any(character => !(char.IsAsciiLetterOrDigit(character) || character == '-')) ||
            module.Version < 1 || string.IsNullOrWhiteSpace(module.Title) ||
            module.Status is not ("published" or "unpublished") || module.Json is null || module.LessonIds is null)
            throw new InvalidOperationException("Published module metadata is invalid.");
        try
        {
            using var document = JsonDocument.Parse(module.Json);
            var root = document.RootElement;
            if (root.ValueKind != JsonValueKind.Object) throw new InvalidOperationException();
            var slugProperty = root.TryGetProperty("moduleSlug", out var moduleSlug) ? moduleSlug :
                root.TryGetProperty("slug", out var slug) ? slug : default;
            if (slugProperty.ValueKind != JsonValueKind.String || slugProperty.GetString() != module.ModuleSlug)
                throw new InvalidOperationException();
            if (root.TryGetProperty("version", out var version) &&
                (!version.TryGetInt32(out var jsonVersion) || jsonVersion != module.Version))
                throw new InvalidOperationException();
            if (root.TryGetProperty("title", out var title) && title.GetString() != module.Title)
                throw new InvalidOperationException();
            if (root.TryGetProperty("lessons", out var lessons))
            {
                var ids = lessons.EnumerateArray().Select(lesson => lesson.GetProperty("lessonId").GetString() ?? "").ToArray();
                if (ids.Length != module.LessonIds.Count || ids.Distinct(StringComparer.Ordinal).Count() != ids.Length ||
                    !ids.ToHashSet(StringComparer.Ordinal).SetEquals(module.LessonIds))
                    throw new InvalidOperationException();
            }
        }
        catch (JsonException exception) { throw new InvalidOperationException("Published module JSON is invalid.", exception); }
        catch (KeyNotFoundException exception) { throw new InvalidOperationException("Published module metadata is invalid.", exception); }
    }
}
