using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;
using Buildwise.Application.Auth;

namespace Buildwise.Infrastructure.Auth;

public sealed class InMemorySessionStore(TimeProvider? timeProvider = null) : ISessionStore
{
    private readonly TimeProvider clock = timeProvider ?? TimeProvider.System;
    private readonly ConcurrentDictionary<string, Session> sessions = new();

    public AuthSessionDto Issue(string memberId, string email)
    {
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        var expiresAt = clock.GetUtcNow().AddHours(8);
        sessions[Digest(token)] = new Session(memberId, expiresAt);
        return new AuthSessionDto(token, memberId, email, expiresAt);
    }

    public string? Resolve(string sessionId)
    {
        if (string.IsNullOrWhiteSpace(sessionId)) return null;
        var key = Digest(sessionId);
        if (!sessions.TryGetValue(key, out var session)) return null;
        if (session.ExpiresAt > clock.GetUtcNow()) return session.MemberId;
        sessions.TryRemove(key, out _);
        return null;
    }

    public void Revoke(string sessionId)
    {
        if (!string.IsNullOrWhiteSpace(sessionId)) sessions.TryRemove(Digest(sessionId), out _);
    }

    private static string Digest(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
    private sealed record Session(string MemberId, DateTimeOffset ExpiresAt);
}
