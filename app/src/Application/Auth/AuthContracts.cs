using System.Security.Cryptography;
namespace Buildwise.Application.Auth;
public sealed record RequestLinkCommand(string Email);
public sealed record RequestLinkResult(bool Accepted, int? RetryAfterSeconds);
public sealed record ConsumeLinkCommand(string Token);
public sealed record AuthSessionDto(string SessionId, string MemberId, string Email, DateTimeOffset ExpiresAt);
public sealed record PasswordAccountCommand(string? Email, string? Password);
public sealed record PasswordCredential(string MemberId, string PasswordHash);
public enum AccountFailureCode { InvalidRequest, AccountUnavailable, InvalidCredentials }
public sealed class AccountAuthException(AccountFailureCode code, string detail) : Exception(detail)
{
    public AccountFailureCode Code { get; } = code;
}

public interface IPasswordCredentialStore
{
    PasswordCredential? Find(string normalizedEmail);
    string? TryCreate(string normalizedEmail, string passwordHash);
    void UpdateHash(string normalizedEmail, string passwordHash);
}

public interface IPasswordAccountService
{
    AuthSessionDto SignUp(PasswordAccountCommand command);
    AuthSessionDto Login(PasswordAccountCommand command);
}

public interface IAuthService
{
    RequestLinkResult RequestLink(RequestLinkCommand command);
    AuthSessionDto ConsumeLink(ConsumeLinkCommand command);
}
public interface IAuthLinkSender { void Send(string email, string token); }
