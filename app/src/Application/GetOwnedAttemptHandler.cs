using Buildwise.Domain;

namespace Buildwise.Application;

public sealed class GetOwnedAttemptHandler(IAttemptRepository repository)
{
    public AttemptDto Handle(Guid id, string ownerId) =>
        CreateAttemptHandler.ToDto(repository.GetOwned(id.ToString(), ownerId));
}

internal static class AttemptOwnership
{
    internal static Attempt GetOwned(this IAttemptRepository repository, string id, string ownerId)
    {
        var attempt = repository.Get(id) ?? throw new KeyNotFoundException("Attempt not found.");
        if (attempt.OwnerId != ownerId) throw new UnauthorizedAccessException("Attempt ownership mismatch.");
        return attempt;
    }
}
