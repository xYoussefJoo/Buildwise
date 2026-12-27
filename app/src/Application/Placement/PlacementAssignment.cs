namespace Buildwise.Application.Placement;

public sealed record PlacementForm(string FormId, string Track, string Level);
public sealed record PlacementAssignment(string AssignmentId, string MemberId, string FormId, string Track, string Level, DateTimeOffset AssignedAt, string Status);
public interface IPlacementAssignmentService
{
    PlacementAssignment Assign(string memberId, string track, string level);
}
public sealed class InMemoryPlacementAssignmentService(IEnumerable<PlacementForm> forms) : IPlacementAssignmentService
{
    private readonly PlacementForm[] forms = forms.ToArray();
    private readonly Dictionary<string, List<string>> exposures = new();
    public PlacementAssignment Assign(string memberId, string track, string level)
    {
        if (string.IsNullOrWhiteSpace(memberId)) throw new ArgumentException("Member is required.");
        var candidates = forms.Where(f => f.Track.Equals(track, StringComparison.OrdinalIgnoreCase) && f.Level.Equals(level, StringComparison.OrdinalIgnoreCase)).ToArray();
        if (candidates.Length == 0) throw new InvalidOperationException("No placement forms are available.");
        lock (exposures)
        {
            exposures.TryGetValue(memberId, out var seen);
            seen ??= exposures[memberId] = [];
            var form = candidates.FirstOrDefault(f => !seen.Contains(f.FormId))
                ?? throw new InvalidOperationException("No unseen placement forms remain.");
            seen.Add(form.FormId);
            return new PlacementAssignment(Guid.NewGuid().ToString(), memberId, form.FormId, form.Track, form.Level, DateTimeOffset.UtcNow, "assigned");
        }
    }
}
