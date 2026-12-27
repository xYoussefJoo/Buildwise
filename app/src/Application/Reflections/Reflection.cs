using Buildwise.Application.Identity;
namespace Buildwise.Application.Reflections;
public sealed record SaveReflectionCommand(string AttemptId, string MissedCategory, string Why, string NextAction);
public sealed record ReflectionDto(string AttemptId, string MemberId, string MissedCategory, string Why, string NextAction, DateTimeOffset SavedAt);
public interface IReflectionStore { void Save(ReflectionDto reflection); ReflectionDto? Get(string memberId, string attemptId); }
public sealed class InMemoryReflectionStore : IReflectionStore
{
    private readonly System.Collections.Concurrent.ConcurrentDictionary<(string MemberId, string AttemptId), ReflectionDto> items = new();
    public void Save(ReflectionDto reflection) => items[(reflection.MemberId, reflection.AttemptId)] = reflection;
    public ReflectionDto? Get(string memberId, string attemptId) => items.TryGetValue((memberId, attemptId), out var result) ? result : null;
}
public sealed class ReflectionHandler(IReflectionStore store, ICurrentMember currentMember, IAttemptRepository attempts)
{
    public ReflectionDto Save(SaveReflectionCommand command)
    {
        if (string.IsNullOrWhiteSpace(command.AttemptId) || string.IsNullOrWhiteSpace(command.MissedCategory) || string.IsNullOrWhiteSpace(command.Why) || string.IsNullOrWhiteSpace(command.NextAction))
            throw new ArgumentException("Reflection fields are required.");
        var attempt = attempts.GetOwned(command.AttemptId, currentMember.MemberId);
        if (attempt.SubmittedAt is null) throw new ResultUnavailableException();
        if (command.MissedCategory.Length > 100 || command.Why.Length > 4000 || command.NextAction.Length > 1000)
            throw new ArgumentException("Reflection is too long.");
        var reflection = new ReflectionDto(command.AttemptId, currentMember.MemberId, command.MissedCategory, command.Why, command.NextAction, DateTimeOffset.UtcNow);
        store.Save(reflection);
        return reflection;
    }
}
