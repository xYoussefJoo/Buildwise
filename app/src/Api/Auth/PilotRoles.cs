using Buildwise.Application.Auth;
using Buildwise.Application.Identity;
using Buildwise.Infrastructure.Auth;

namespace Buildwise.Api.Auth;

// Server-only configuration for synthetic accounts. Membership alone never grants staff access.
internal sealed class PilotRoles : IPilotRoles
{
    private readonly HashSet<string> admins;
    private readonly string[] reviewers;

    public PilotRoles(IMemberDirectory directory, IPasswordCredentialStore credentials)
    {
        static IEnumerable<string> Addresses(string key) =>
            (Environment.GetEnvironmentVariable(key) ?? "")
                .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
                .Select(address => address.ToLowerInvariant()).Where(address => address.Contains('@'));

        var invited = Addresses("BUILDWISE_TEST_INVITES").ToHashSet();
        IEnumerable<string> Staff(string key)
        {
            foreach (var address in Addresses(key))
            {
                // Reserve the identity even if the invitation list is incomplete.
                var id = directory.GetOrCreate(address);
                if (invited.Contains(address) && credentials.Find(address) is null)
                    yield return id;
            }
        }

        admins = Staff("BUILDWISE_TEST_ADMINS").ToHashSet();
        reviewers = Staff("BUILDWISE_TEST_REVIEWERS").Except(admins).Order(StringComparer.Ordinal).ToArray();
    }

    public string Role(string memberId) => admins.Contains(memberId) ? "admin" :
        reviewers.Contains(memberId) ? "reviewer" : "member";

    // Stable across restarts with the same roster. Admins can cover an empty roster.
    public string? ReviewerFor(Guid id) => reviewers.Length == 0 ? null :
        reviewers[BitConverter.ToUInt32(id.ToByteArray()) % reviewers.Length];
}
