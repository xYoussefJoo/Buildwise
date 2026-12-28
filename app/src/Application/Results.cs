using Buildwise.Application.Scoring;
using Buildwise.Domain;

namespace Buildwise.Application;

public sealed record ResultDto(string Status, int Caught, int Missed, int FalseAlarms,
    bool HumanReviewPending, decimal[]? QualitativeScores, decimal[]? ExplanationScores,
    [property: System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)]
    string? Feedback = null);
public sealed record ReflectionReceiptDto(string AttemptId, DateTimeOffset SavedAt);

public interface IExpectedFindings
{
    IReadOnlyList<ExpectedFinding> Read(string id, int version, ContentKind kind);
}

public interface IAttemptStore : IAttemptRepository
{
    ResultDto? Result(string id);
    // Compare against the draft loaded before editing. Submission and score commit together.
    bool TrySave(Attempt attempt, int priorRevision, string? key, ResultDto? score);
}

public sealed class ResultUnavailableException : Exception;
public sealed class AttemptConflictException : Exception;

public sealed class GetAttemptResultHandler(IAttemptStore store)
{
    public ResultDto Handle(Guid id, string ownerId)
    {
        var attempt = store.GetOwned(id.ToString(), ownerId);
        return store.Result(attempt.Id) ?? throw new ResultUnavailableException();
    }
}
