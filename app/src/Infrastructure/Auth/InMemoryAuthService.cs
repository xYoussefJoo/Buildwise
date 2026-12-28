using Buildwise.Application.Auth;
using System.Collections.Concurrent;
using System.Security.Cryptography;
namespace Buildwise.Infrastructure.Auth;
public interface IMemberDirectory
{
    string GetOrCreate(string email);
}

public sealed class InvitePolicy(IEnumerable<string> addresses)
{
    private readonly HashSet<string> allowed = addresses.Select(x => x.Trim().ToLowerInvariant())
        .Where(x => x.Contains('@')).ToHashSet(StringComparer.Ordinal);
    private readonly Dictionary<string, Queue<DateTimeOffset>> requests = new();

    internal bool TryRequest(string address, DateTimeOffset now)
    {
        if (!allowed.Contains(address)) return false;
        lock (requests)
        {
            if (!requests.TryGetValue(address, out var times)) requests[address] = times = new();
            while (times.TryPeek(out var sent) && sent.AddMinutes(15) <= now) times.Dequeue();
            if (times.Count >= 3) return false;
            times.Enqueue(now);
            return true;
        }
    }
}

public sealed class InMemoryAuthService(IAuthLinkSender sender, ISessionStore sessions, IMemberDirectory? directory = null,
    InvitePolicy? invites = null, TimeProvider? timeProvider = null,
    IPasswordCredentialStore? credentials = null) : IAuthService
{
    private readonly TimeProvider clock = timeProvider ?? TimeProvider.System;

    private readonly ConcurrentDictionary<string, PendingLink> pending = new();
    private readonly ConcurrentDictionary<string, string> memberIds = new(StringComparer.Ordinal);
    private readonly TimeSpan lifetime = TimeSpan.FromMinutes(15);
    public RequestLinkResult RequestLink(RequestLinkCommand command)
    {
        var now = clock.GetUtcNow();
        var address = command.Email?.Trim().ToLowerInvariant();
        if (address is null || invites?.TryRequest(address, now) != true
            || credentials?.Find(address) is not null) return new(true, null);
        foreach (var pair in pending)
            if (pair.Value.ExpiresAt <= now) pending.TryRemove(pair.Key, out _);
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var digest = Digest(token);
        pending[digest] = new PendingLink(address, now.Add(lifetime));
        sender.Send(address, token);
        return new(true, null);
    }
    public AuthSessionDto ConsumeLink(ConsumeLinkCommand command)
    {
        if (string.IsNullOrWhiteSpace(command.Token) || !pending.TryRemove(Digest(command.Token), out var link) || link.ExpiresAt <= clock.GetUtcNow())
            throw new InvalidOperationException("Invalid or expired sign-in link.");
        var memberId = directory?.GetOrCreate(link.Email)
            ?? memberIds.GetOrAdd(link.Email, static _ => Guid.NewGuid().ToString("N"));
        // Once the directory has reserved this address, a competing signup cannot claim it.
        if (credentials?.Find(link.Email) is not null)
            throw new InvalidOperationException("Invalid or expired sign-in link.");
        return sessions.Issue(memberId, link.Email);
    }
    private static string Digest(string value) => Convert.ToHexString(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(value)));
    private sealed record PendingLink(string Email, DateTimeOffset ExpiresAt);
}
public sealed class NullAuthLinkSender : IAuthLinkSender { public void Send(string email, string token) { } }
