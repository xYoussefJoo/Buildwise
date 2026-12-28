using Buildwise.Domain;
namespace Buildwise.Application;
public sealed record LearnerContentDto(string StableId,int Version,string Type,string Track,string Level,string ModuleSlug,string Title,string Brief,IReadOnlyList<LearnerFileDto> Files,int[] EstimatedMinutes,string Status);
public sealed record LearnerFileDto(string Path,string Language,string Diff);
public sealed record PublishedModule(string ModuleSlug, int Version, string Title, string Status,
    bool Synthetic, string Json, IReadOnlySet<string> LessonIds);
public interface IPublishedModuleProvider
{
    PublishedModule? Get(string moduleSlug, int version);
    PublishedModule? Current(string moduleSlug);
    IReadOnlyList<PublishedModule> Published();
    IReadOnlyList<PublishedModule> PublishedVersions();
}
public sealed record ModuleProgressDto(string ModuleSlug, int Version, IReadOnlyList<string> CompletedLessonIds);
public interface IModuleProgressStore
{
    ModuleProgressDto Get(string memberId, PublishedModule module);
    ModuleProgressDto Set(string memberId, PublishedModule module, string lessonId, bool completed);
}
public sealed record CreateAttemptRequest(string ContentStableId,int ContentVersion,string Kind);
public sealed record AttemptDto(Guid Id,string ContentStableId,int ContentVersion,string Kind,string Status,DateTimeOffset StartedAt,DateTimeOffset? SubmittedAt,int AttemptOrdinal,IReadOnlyList<FindingDto> Findings,int Revision = 0);
public sealed record FindingDto(string FindingId,string File,int FromLine,int ToLine,string Category,string Explanation);
public interface IAttemptRepository
{
    Attempt? Get(string id);
    void Add(Attempt attempt);
}

public interface ICreateAttemptHandler
{
    AttemptDto Handle(CreateAttemptRequest request, string ownerId);
}

public sealed class CreateAttemptHandler(IAttemptRepository repository, ILearnerContentProvider provider) : ICreateAttemptHandler
{
    public AttemptDto Handle(CreateAttemptRequest request, string ownerId)
    {
        if (string.IsNullOrWhiteSpace(request.ContentStableId) || request.ContentVersion < 1)
            throw new ArgumentException("Invalid content pin.");

        if (!string.Equals(request.Kind, nameof(ContentKind.DailyDiff), StringComparison.OrdinalIgnoreCase))
            throw new ArgumentException("Invalid content kind.");

        var content = provider.Resolve(request.ContentStableId, request.ContentVersion, ContentKind.DailyDiff);
        if (content is null || content.Projection.Status != "published")
            throw new ArgumentException("Invalid content pin.");
        var attempt = Attempt.Start(Guid.NewGuid().ToString(), ownerId, content.Pin);
        repository.Add(attempt);
        return ToDto(attempt);
    }

    public static AttemptDto ToDto(Attempt attempt) => new(
        Guid.Parse(attempt.Id), attempt.ContentStableId, attempt.ContentVersion,
        attempt.Kind.ToString(), attempt.Status.ToString().ToLowerInvariant(),
        attempt.StartedAt, attempt.SubmittedAt, attempt.Ordinal,
        attempt.Findings.Select((f, i) => new FindingDto(i.ToString(), f.File, f.FromLine, f.ToLine, f.Category, f.Explanation)).ToArray(), attempt.Revision);
}


