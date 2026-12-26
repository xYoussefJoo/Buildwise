using Buildwise.Application.Auth;
using Buildwise.Infrastructure.Auth;
var sender = new FakeSender();
var service = new InMemoryAuthService(sender);
var safe = service.RequestLink(new RequestLinkCommand("missing@example.com"));
if (!safe.Accepted) throw new Exception("request must be non-enumerating");
var first = service.ConsumeLink(new ConsumeLinkCommand(sender.Token));
if (first.Email != "missing@example.com") throw new Exception("session email mismatch");
try { service.ConsumeLink(new ConsumeLinkCommand(sender.Token)); throw new Exception("link was reusable"); } catch (InvalidOperationException) { }
Console.WriteLine("PASS auth link is safe and single-use");
if (first.SessionId.Length != 64 || first.SessionId == sender.Token)
    throw new Exception("expected an independent 256-bit session token encoded as hex");

var clock = new TestClock();
ISessionStore sessions = new InMemorySessionStore(clock);
IAuthService auth = new InMemoryAuthService(sender, sessions);
var email = "member@example.test";
if (auth.RequestLink(new("invalid")) != auth.RequestLink(new(email)))
    throw new Exception("request response discloses email validity");
var session = auth.ConsumeLink(new(sender.Token));
if (session.ExpiresAt != clock.Now.AddHours(8) || sessions.Resolve(session.SessionId) != session.MemberId)
    throw new Exception("issued session must resolve for eight hours");
if (sessions.Resolve(sender.Token) != null || sessions.Resolve("") != null)
    throw new Exception("unknown or empty session accepted");
auth.RequestLink(new(" " + email + " "));
var other = auth.ConsumeLink(new(sender.Token));
if (!Guid.TryParse(session.MemberId, out _) || session.MemberId != other.MemberId || other.Email != email)
    throw new Exception("expected a stable opaque member ID for the trimmed email");
auth.RequestLink(new("second@example.test"));
if (auth.ConsumeLink(new(sender.Token)).MemberId == session.MemberId)
    throw new Exception("distinct members share an ID");
Console.WriteLine("PASS trimmed email maps to a stable opaque member ID");
sessions.Revoke(other.SessionId);
if (sessions.Resolve(other.SessionId) != null) throw new Exception("revoked session accepted");
clock.Now = session.ExpiresAt.AddTicks(-1);
if (sessions.Resolve(session.SessionId) != session.MemberId) throw new Exception("valid session lost");
clock.Now = session.ExpiresAt;
if (sessions.Resolve(session.SessionId) != null) throw new Exception("expired session accepted");
Console.WriteLine("PASS issued sessions resolve independently, expire at eight hours and support revocation");

sealed class TestClock : TimeProvider
{
    public DateTimeOffset Now { get; set; } = DateTimeOffset.UnixEpoch;
    public override DateTimeOffset GetUtcNow() => Now;
}
sealed class FakeSender : IAuthLinkSender { public string Token { get; private set; } = ""; public void Send(string email, string token) => Token = token; }
