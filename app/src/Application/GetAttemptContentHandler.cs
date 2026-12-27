using Buildwise.Domain;

namespace Buildwise.Application;

public sealed record LearnerContent(ContentVersion Pin, LearnerContentDto Projection);

public interface ILearnerContentProvider
{
    // Resolve only this exact pin. Existing attempts never advance to a newer version.
    LearnerContent? Resolve(string stableId, int version, ContentKind kind);
}

public sealed class ContentUnavailableException : Exception;

public sealed class GetAttemptContentHandler(IAttemptRepository repository, ILearnerContentProvider provider)
{
    public LearnerContentDto Handle(Guid id, string ownerId)
    {
        var attempt = repository.GetOwned(id.ToString(), ownerId);
        return provider.Resolve(attempt.ContentStableId, attempt.ContentVersion, attempt.Kind)?.Projection
            ?? throw new ContentUnavailableException();
    }
}
