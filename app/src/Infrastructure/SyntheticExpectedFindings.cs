using Buildwise.Application;
using Buildwise.Application.Scoring;
using Buildwise.Domain;

namespace Buildwise.Infrastructure;

public sealed class SyntheticExpectedFindings(IPublishedModuleProvider? modules = null) : IExpectedFindings
{
    private readonly IPublishedModuleProvider publishedModules = modules ?? new EmbeddedPublishedModuleProvider();

    public IReadOnlyList<ExpectedFinding> Read(string id, int version, ContentKind kind) =>
        SyntheticLearnerContent.Challenges(publishedModules).FirstOrDefault(challenge => challenge.StableId == id && challenge.Version == version) is { StableId: not null } challenge && kind == ContentKind.DailyDiff
            ? DiscountReview(challenge.Path)
            : (id, version, kind) switch
        {
            ("sample", 1, ContentKind.DailyDiff) => [new("a.ts", 1, 1, "bug", "one"), new("b.ts", 2, 2, "bug", "two"),
                new("b.ts", 1, 1, "other", "declaration", IsDistractor: true)],
            (_, 1, ContentKind.DailyDiff) when SyntheticLearnerContent.PracticeIds.Contains(id) =>
                ProductReview(SyntheticLearnerContent.Products(id.StartsWith("pagination-ts-", StringComparison.Ordinal)).Path),
            _ => throw new ResultUnavailableException()
        };

    private static ExpectedFinding[] DiscountReview(string file) =>
    [
        new(file, 2, 2, "correctness", "threshold", ["bug"]),
        new(file, 1, 1, "style", "naming preference", IsDistractor: true)
    ];

    private static ExpectedFinding[] ProductReview(string file) =>
    [
        new(file, 3, 3, "correctness", "ordering", ["bug"]),
        new(file, 1, 1, "performance", "signature", IsDistractor: true)
    ];
}
