using Buildwise.Domain;
namespace Buildwise.Application;
public sealed record LearnerContentDto(string StableId,int Version,string Type,string Track,string Level,string ModuleSlug,string Title,string Brief,IReadOnlyList<LearnerFileDto> Files,int[] EstimatedMinutes,string Status);
public sealed record LearnerFileDto(string Path,string Language,string Diff);
public sealed record CreateAttemptRequest(string ContentStableId,int ContentVersion,string Kind);
public sealed record AttemptDto(Guid Id,string ContentStableId,int ContentVersion,string Kind,string Status,DateTimeOffset StartedAt,DateTimeOffset? SubmittedAt,int AttemptOrdinal,IReadOnlyList<FindingDto> Findings);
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

public sealed class CreateAttemptHandler(IAttemptRepository repository) : ICreateAttemptHandler
{
    public AttemptDto Handle(CreateAttemptRequest request, string ownerId)
    {
        if (string.IsNullOrWhiteSpace(request.ContentStableId) || request.ContentVersion < 1)
            throw new ArgumentException("Invalid content pin.");

        if (!Enum.TryParse<ContentKind>(request.Kind, ignoreCase: true, out var kind))
            throw new ArgumentException("Invalid content kind.");

        var content = new ContentVersion(request.ContentStableId, request.ContentVersion, kind, Track.TypeScript, Level.Junior);
        var attempt = Attempt.Start(Guid.NewGuid().ToString(), ownerId, content);
        repository.Add(attempt);
        return ToDto(attempt);
    }

    public static AttemptDto ToDto(Attempt attempt) => new(
        Guid.Parse(attempt.Id), attempt.ContentStableId, attempt.ContentVersion,
        attempt.Kind.ToString(), attempt.Status.ToString().ToLowerInvariant(),
        attempt.StartedAt, attempt.SubmittedAt, 1,
        attempt.Findings.Select((f, i) => new FindingDto(i.ToString(), f.File, f.FromLine, f.ToLine, f.Category, f.Explanation)).ToArray());
}


