using Buildwise.Application;
using Buildwise.Application.Scoring;
using Buildwise.Domain;

namespace Buildwise.Infrastructure;

public sealed class SyntheticExpectedFindings : IExpectedFindings
{
    public IReadOnlyList<ExpectedFinding> Read(string id, int version, ContentKind kind) =>
        (id, version, kind) switch
        {
            ("sample", 1, ContentKind.DailyDiff) => [new("a.ts", 1, 1, "bug", "one"), new("b.ts", 2, 2, "bug", "two")],
            _ => throw new ResultUnavailableException()
        };
}
