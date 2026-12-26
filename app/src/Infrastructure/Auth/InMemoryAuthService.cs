using Buildwise.Application.Auth;
using System.Collections.Concurrent;
using System.Security.Cryptography;
namespace Buildwise.Infrastructure.Auth;
public interface IMemberDirectory
{
    string GetOrCreate(string email);
}

public sealed class InMemoryAuthService(IAuthLinkSender sender, ISessionStore sessions, IMemberDirectory? directory = null) : IAuthService
{
    public InMemoryAuthService(IAuthLinkSender sender) : this(sender, new InMemorySessionStore()) { }

    private readonly ConcurrentDictionary<string, PendingLink> pending = new();
    private readonly ConcurrentDictionary<string, string> memberIds = new(StringComparer.Ordinal);
    private readonly TimeSpan lifetime = TimeSpan.FromMinutes(15);
    public RequestLinkResult RequestLink(RequestLinkCommand command)
    {
        if (string.IsNullOrWhiteSpace(command.Email) || !command.Email.Contains('@')) return new(true, null);
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var digest = Digest(token);
        pending[digest] = new PendingLink(command.Email.Trim(), DateTimeOffset.UtcNow.Add(lifetime));
        sender.Send(command.Email.Trim(), token);
        return new(true, null);
    }
    public AuthSessionDto ConsumeLink(ConsumeLinkCommand command)
    {
        if (string.IsNullOrWhiteSpace(command.Token) || !pending.TryRemove(Digest(command.Token), out var link) || link.ExpiresAt <= DateTimeOffset.UtcNow)
            throw new InvalidOperationException("Invalid or expired sign-in link.");
        var memberId = directory?.GetOrCreate(link.Email)
            ?? memberIds.GetOrAdd(link.Email, static _ => Guid.NewGuid().ToString("N"));
        return sessions.Issue(memberId, link.Email);
    }
    private static string Digest(string value) => Convert.ToHexString(SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(value)));
    private sealed record PendingLink(string Email, DateTimeOffset ExpiresAt);
}
public sealed class NullAuthLinkSender : IAuthLinkSender { public void Send(string email, string token) { } }
