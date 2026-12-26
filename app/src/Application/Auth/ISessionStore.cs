namespace Buildwise.Application.Auth;

public interface ISessionStore
{
    AuthSessionDto Issue(string memberId, string email);
    string? Resolve(string sessionId);
    void Revoke(string sessionId);
}
