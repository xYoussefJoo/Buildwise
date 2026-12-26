using System.Security.Cryptography;
namespace Buildwise.Application.Auth;
public sealed record RequestLinkCommand(string Email);
public sealed record RequestLinkResult(bool Accepted, int? RetryAfterSeconds);
public sealed record ConsumeLinkCommand(string Token);
public sealed record AuthSessionDto(string SessionId, string MemberId, string Email, DateTimeOffset ExpiresAt);
public interface IAuthService
{
    RequestLinkResult RequestLink(RequestLinkCommand command);
    AuthSessionDto ConsumeLink(ConsumeLinkCommand command);
}
public interface IAuthLinkSender { void Send(string email, string token); }
