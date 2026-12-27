namespace Buildwise.Application;

public sealed record DraftPosition(DateTimeOffset StartedAt, Guid Id);

public sealed record DraftSummaryDto(Guid Id, string ContentStableId, int ContentVersion,
    string Kind, string Status, DateTimeOffset StartedAt);

public interface IDraftQueries
{
    IReadOnlyList<DraftSummaryDto> ListDrafts(string ownerId, DraftPosition? after, int limit);
}
