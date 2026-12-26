using Buildwise.Application.Auth;
using Buildwise.Application.Placement;
using Buildwise.Application.Reflections;
using Buildwise.Infrastructure.Auth;
using Buildwise.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using System.Text;

internal static class MemberTests
{
    public static void Check(string path)
    {
        var clock = new Clock();
        AuthSessionDto SignIn(string email)
        {
            var sender = new Sender();
            var service = new InMemoryAuthService(sender, new SqliteSessionStore(path, clock), new SqliteMemberDirectory(path));
            service.RequestLink(new RequestLinkCommand(email));
            return service.ConsumeLink(new ConsumeLinkCommand(sender.Token));
        }

        var first = SignIn("first@example.test");
        static string Digest(string value) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(value)));
        using (var db = new BuildwiseDb(path))
        {
            var stored = db.Database.SqlQuery<string>($"""
                SELECT TokenDigest AS Value FROM Sessions WHERE MemberId = {first.MemberId}
                """).Single();
            var address = db.Database.SqlQuery<string>($"""
                SELECT AddressDigest AS Value FROM Members WHERE MemberId = {first.MemberId}
                """).Single();
            if (stored != Digest(first.SessionId) || address != Digest(first.Email))
                throw new Exception("Session and member lookups must use digests");
        }
        var other = SignIn("other@example.test");
        var sessions = new SqliteSessionStore(path, clock);
        if (sessions.Resolve(first.SessionId) != first.MemberId || first.MemberId == other.MemberId ||
            sessions.Resolve("unknown") != null || first.ExpiresAt != clock.Now.AddHours(8))
            throw new Exception("Session identity or lifetime mismatch");
        sessions.Revoke(first.SessionId);
        if (new SqliteSessionStore(path, clock).Resolve(first.SessionId) != null)
            throw new Exception("Revocation lost on reopen");
        clock.Now = other.ExpiresAt;
        if (sessions.Resolve(other.SessionId) != null) throw new Exception("Expired session accepted");
        if (SignIn(" first@example.test ").MemberId != first.MemberId) throw new Exception("Member lost on reopen");

        IReflectionStore store = new SqliteReflectionStore(path);
        var reflection = new ReflectionDto("attempt", first.MemberId, "category", "reason", "next", clock.Now);
        store.Save(reflection);
        var edited = reflection with { NextAction = "updated" };
        store.Save(edited);
        store = new SqliteReflectionStore(path);
        if (store.Get(first.MemberId, "attempt") != edited || store.Get(other.MemberId, "attempt") != null)
            throw new Exception("Reflection update or owner isolation failed");

        string Assign(string id) => new SqlitePlacementAssignmentService(path,
            [new("a", "ts", "junior"), new("b", "ts", "junior")]).Assign(id, "TS", "Junior").FormId;
        if (Assign(first.MemberId) != "a" || Assign(other.MemberId) != "a" ||
            Assign(first.MemberId) != "b" || Assign(first.MemberId) != "a")
            throw new Exception("Placement exposure lost or shared");
        Console.WriteLine("PASS SQLite member identity, sessions, reflection isolation and placement exposure survive reopen");
    }

    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UnixEpoch;
        public override DateTimeOffset GetUtcNow() => Now;
    }

    private sealed class Sender : IAuthLinkSender
    {
        public string Token { get; private set; } = "";
        public void Send(string email, string token) => Token = token;
    }
}
