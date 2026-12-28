using Buildwise.Application.Auth;
using Buildwise.Infrastructure.Auth;
using Buildwise.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
var sender = new FakeSender();
var service = new InMemoryAuthService(sender, new InMemorySessionStore(), invites: new InvitePolicy(["missing@example.com"]));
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
IAuthService auth = new InMemoryAuthService(sender, sessions, invites: new InvitePolicy(["member@example.test", "second@example.test"]));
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

var gateSender = new FakeSender();
var denied = new InMemoryAuthService(gateSender, sessions).RequestLink(new(email));
if (gateSender.Token != "") throw new Exception("missing allowlist accepted");
var gate = new InMemoryAuthService(gateSender, sessions, invites: new InvitePolicy([email]), timeProvider: clock);
if (gate.RequestLink(new("other@example.test")) != denied || gateSender.Token != "") throw new Exception("uninvited address");
for (var i = 0; i < 3; i++)
{
    var previous = gateSender.Token;
    if (gate.RequestLink(new(email.ToUpperInvariant())) != denied || previous == gateSender.Token)
        throw new Exception("eligible request rejected");
}
var last = gateSender.Token;
if (gate.RequestLink(new(email)) != denied || last != gateSender.Token) throw new Exception("throttle failed");
clock.Now = clock.Now.AddMinutes(15);
try { gate.ConsumeLink(new(last)); throw new Exception("expired link accepted"); } catch (InvalidOperationException) { }
gate.RequestLink(new(email));
if (last == gateSender.Token || gate.ConsumeLink(new(gateSender.Token)).Email != email)
    throw new Exception("throttle did not recover");
Console.WriteLine("PASS default-deny invite eligibility, non-enumerating throttle and link expiry");

var path = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.db");
try
{
    using (var db = new BuildwiseDb(path)) db.Database.Migrate();
    var profile = new SqliteOnboarding(path);
    profile.Update("one", new("ts", "junior", "Practice"));
    profile.Update("one", new(null, "mid", null));
    profile.Record("one", new("contentReuse", "v1", true));
    profile.Record("one", new("contentReuse", "v1", false));
    if (profile.Read("one").Status != "active") throw new Exception("optional consent blocked access");
    profile.Record("one", new("claudeScoring", "v1", true));
    var restored = new SqliteOnboarding(path).Read("one");
    if (restored is not { Role: "member", Status: "active", Goal: "Practice", Track: "ts", Level: "mid", AiScoringEnabled: false }
        || restored.Consents.Count != 2 || restored.Consents.Single(x => x.Purpose == "contentReuse").Granted
        || profile.Read("two") is not { Track: null, Consents.Count: 0 }) throw new Exception("profile or consent state");
    try { profile.Update("one", new("go", "senior", null)); throw new Exception("unsupported preferences"); } catch (ArgumentException) {}
    try { profile.Record("one", new("claudeScoring", "bogus", true)); throw new Exception("unknown policy version"); } catch (ArgumentException) {}
    using var check = new BuildwiseDb(path);
    if (check.Database.SqlQueryRaw<int>("SELECT count(*) AS Value FROM ConsentEvents").Single() != 3)
        throw new Exception("consent was not append only");
    Console.WriteLine("PASS SQLite onboarding, preference validation, consent history, AI disabled and owner isolation");
}
finally { File.Delete(path); }

sealed class TestClock : TimeProvider
{
    public DateTimeOffset Now { get; set; } = DateTimeOffset.UnixEpoch;
    public override DateTimeOffset GetUtcNow() => Now;
}
sealed class FakeSender : IAuthLinkSender { public string Token { get; private set; } = ""; public void Send(string email, string token) => Token = token; }
