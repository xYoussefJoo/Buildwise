using Buildwise.Application;
using Buildwise.Domain;

namespace Buildwise.Infrastructure;

public sealed class InMemoryAttemptRepository : IAttemptStore, IDraftQueries
{
    private readonly Dictionary<string, (Attempt Attempt, ResultDto? Result)> items = new();

    public Attempt? Get(string id)
    {
        lock (items) return items.GetValueOrDefault(id).Attempt;
    }

    public void Add(Attempt attempt)
    {
        lock (items)
        {
            attempt.SetOrdinal(1 + items.Values.Count(x => x.Attempt.OwnerId == attempt.OwnerId &&
                x.Attempt.ContentStableId == attempt.ContentStableId && x.Attempt.ContentVersion == attempt.ContentVersion));
            items.Add(attempt.Id, (attempt, null));
        }
    }

    public IReadOnlyList<DraftSummaryDto> ListDrafts(string ownerId, DraftPosition? after, int limit)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(limit);
        var afterId = after?.Id.ToString();
        lock (items)
        {
            return items.Values.Select(x => x.Attempt)
                .Where(a => a.OwnerId == ownerId && a.Status == AttemptStatus.Draft)
                .Where(a => after == null || a.StartedAt < after.StartedAt ||
                    (a.StartedAt == after.StartedAt && string.CompareOrdinal(a.Id, afterId) > 0))
                .OrderByDescending(a => a.StartedAt)
                .ThenBy(a => a.Id, StringComparer.Ordinal)
                .Take(limit)
                .Select(a => new DraftSummaryDto(Guid.Parse(a.Id), a.ContentStableId, a.ContentVersion,
                    a.Kind.ToString(), "draft", a.StartedAt))
                .ToArray();
        }
    }

    public ResultDto? Result(string id)
    {
        lock (items) return items.GetValueOrDefault(id).Result;
    }

    public bool TrySave(Attempt attempt, int priorRevision, string? key, ResultDto? score)
    {
        lock (items)
        {
            var current = items.GetValueOrDefault(attempt.Id).Attempt;
            if (current == null || current.OwnerId != attempt.OwnerId ||
                current.SubmittedAt != null || current.Revision != priorRevision) return false;
            items[attempt.Id] = (attempt, score);
            return true;
        }
    }
}
