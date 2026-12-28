using Buildwise.Application;
using Buildwise.Domain;
using System.Text.Json;

namespace Buildwise.Infrastructure;

public sealed class SyntheticLearnerContent : ILearnerContentProvider
{
    public const string ModuleSlug = "how-senior-engineers-review-code";
    public static IReadOnlyList<string> PracticeIds { get; } = Array.AsReadOnly(new[]
    {
        "pagination-ts-junior", "pagination-ts-mid", "pagination-dotnet-junior", "pagination-dotnet-mid"
    });
    private readonly IPublishedModuleProvider modules;

    public SyntheticLearnerContent(IPublishedModuleProvider? modules = null) =>
        this.modules = modules ?? new EmbeddedPublishedModuleProvider();

    internal static LearnerFileDto Products(bool ts) => ts
        ? new("src/products.ts", "ts", """
            +export async function listProducts(page: number, size: number) {
            +  return db.product.findMany({
            +    orderBy: { price: 'asc' },
            +    skip: (page - 1) * size,
            +    take: size
            +  });
            +}
            """)
        : new("src/Products.cs", "csharp", """
            +public Task<List<Product>> ListProducts(int page, int size) {
            +    return db.Products
            +        .OrderBy(p => p.Price)
            +        .Skip((page - 1) * size)
            +        .Take(size)
            +        .ToListAsync();
            +}
            """);

    public LearnerContent? Resolve(string stableId, int version, ContentKind kind)
    {
        if (version != 1 || kind != ContentKind.DailyDiff) return null;
        if (PracticeIds.Contains(stableId))
        {
            var ts = stableId.StartsWith("pagination-ts-", StringComparison.Ordinal);
            var junior = stableId.EndsWith("-junior", StringComparison.Ordinal);
            var exercise = new ContentVersion(stableId, version, kind, ts ? Track.TypeScript : Track.DotNet,
                junior ? Level.Junior : Level.Mid);
            const string brief = "An AI assistant wrote this product listing. With a fixed catalog, browsing pages in ascending price order must show every product exactly once. Page and size are validated positive integers, pages start at 1 and each request queries the database independently. Explain a blocking risk, its user impact, a correction and a regression test. ";
            var prompt = junior
                ? "Trace pages 1 and 2 with size 2. Products A, B, C and D cost 5, 10, 10 and 15. What can a shopper see?"
                : "Construct a minimal reproduction and explain which guarantees would change if the catalog were being updated.";
            return new(exercise, new(stableId, version, "dailyDiff", ts ? "ts" : "dotnet",
                junior ? "junior" : "mid", ModuleSlug, "Product catalog pagination", brief + prompt,
                [Products(ts)], [15, 20], "published"));
        }
        if (ResolveChallenge(stableId, version, kind) is { } challenge) return challenge;
        if (stableId != "sample") return null;

        var pin = new ContentVersion(stableId, version, kind, Track.TypeScript, Level.Junior);
        var projection = new LearnerContentDto(stableId, version, "dailyDiff", "ts", "junior", "sample",
            "Synthetic review practice", "Review the proposed changes to a small basket calculator.",
            [
                new("a.ts", "ts", "+export const subtotal = (unit: number, count: number) => unit + count;"),
                new("b.ts", "ts", "+export function total(amount: number, shipping: number) {\n+  return amount - shipping;\n+}")
            ], [5], "published");
        return new LearnerContent(pin, projection);
    }

    public static IReadOnlyList<(string StableId, int Version, string Track, string Level, string Path, string Language)> Challenges(
        IPublishedModuleProvider? provider = null)
    {
        provider ??= new EmbeddedPublishedModuleProvider();
        return provider.PublishedVersions()
            .Where(module => module.ModuleSlug == "clean-code")
            .SelectMany(module => ReadChallenges(module.Json))
            .ToArray();
    }

    private static IReadOnlyList<(string StableId, int Version, string Track, string Level, string Path, string Language)> ReadChallenges(string json)
    {
        using var document = JsonDocument.Parse(json);
        if (!document.RootElement.TryGetProperty("finalChallenge", out var challenge)) return [];
        var result = new List<(string, int, string, string, string, string)>();
        foreach (var (trackName, trackValue) in new[]
        {
            ("typescript", "ts"), ("csharp", "dotnet")
        })
        {
            var track = challenge.GetProperty("tracks").GetProperty(trackName);
            foreach (var (variantName, level) in new[] { ("juniorVariant", "junior"), ("midVariant", "mid") })
            {
                var variant = track.GetProperty(variantName);
                result.Add((variant.GetProperty("stableId").GetString()!, variant.GetProperty("version").GetInt32(),
                    trackValue, level, track.GetProperty("file").GetString()!, track.GetProperty("language").GetString()!));
            }
        }
        return result;
    }

    private LearnerContent? ResolveChallenge(string stableId, int version, ContentKind kind)
    {
        if (kind != ContentKind.DailyDiff) return null;
        var published = modules.Get("clean-code", version);
        if (published is null) return null;
        var challenge = ReadChallenges(published.Json).FirstOrDefault(item => item.StableId == stableId && item.Version == version);
        if (challenge.StableId is null) return null;
        using var document = JsonDocument.Parse(published.Json);
        var root = document.RootElement;
        var final = root.GetProperty("finalChallenge");
        var trackKey = challenge.Track == "ts" ? "typescript" : "csharp";
        var variantKey = challenge.Level == "junior" ? "juniorVariant" : "midVariant";
        var variant = final.GetProperty("tracks").GetProperty(trackKey).GetProperty(variantKey);
        var sampleDiff = final.GetProperty("sampleDiffs").GetProperty(trackKey).GetString()!.Replace("\\n", "\n", StringComparison.Ordinal);
        var brief = final.GetProperty("brief").GetString() + " " + variant.GetProperty("brief").GetString();
        var pin = new ContentVersion(stableId, version, kind,
            challenge.Track == "ts" ? Track.TypeScript : Track.DotNet,
            challenge.Level == "junior" ? Level.Junior : Level.Mid);
        var projection = new LearnerContentDto(stableId, version, "dailyDiff", challenge.Track, challenge.Level,
            "clean-code", "Order discount review", brief!, [new(challenge.Path, challenge.Language, sampleDiff)],
            final.GetProperty("estimatedMinutes").EnumerateArray().Select(item => item.GetInt32()).ToArray(), "published");
        return new(pin, projection);
    }
}
