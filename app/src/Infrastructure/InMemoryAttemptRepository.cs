using Buildwise.Application;
using Buildwise.Domain;

namespace Buildwise.Infrastructure;

public sealed class InMemoryAttemptRepository : IAttemptStore
{
    private readonly Dictionary<string, (Attempt Attempt, ResultDto? Result)> items = new();

    public Attempt? Get(string id)
    {
        lock (items) return items.GetValueOrDefault(id).Attempt;
    }

    public void Add(Attempt attempt)
    {
        lock (items) items.Add(attempt.Id, (attempt, null));
    }

    public ResultDto? Result(string id)
    {
        lock (items) return items.GetValueOrDefault(id).Result;
    }

    public bool TrySave(Attempt attempt, int priorCount, string? key, ResultDto? score)
    {
        lock (items)
        {
            var current = items.GetValueOrDefault(attempt.Id).Attempt;
            if (current == null || current.OwnerId != attempt.OwnerId ||
                current.SubmittedAt != null || current.Findings.Count != priorCount) return false;
            items[attempt.Id] = (attempt, score);
            return true;
        }
    }
}
