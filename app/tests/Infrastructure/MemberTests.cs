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
            var service = new InMemoryAuthService(sender, new SqliteSessionStore(path, clock),
                new SqliteMemberDirectory(path), new InvitePolicy([email.Trim()]));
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
            Assign(first.MemberId) != "b")
            throw new Exception("Placement exposure lost or shared");
        Reject<InvalidOperationException>(() => Assign(first.MemberId));
        var workspace = new PlacementWorkspace(path, clock);
        Reject<ArgumentException>(() => workspace.Start("owner", "go", "junior"));
        Reject<ArgumentException>(() => workspace.Start("owner", "ts", "senior"));
        var placement = workspace.Start("owner", "ts", "junior");
        var id = placement.PlacementId;
        if (workspace.Start("another", "ts", "junior").FormId == placement.FormId)
            throw new Exception("expected balanced initial assignments");
        if (workspace.Start("owner", "ts", "mid").PlacementId != id) throw new Exception("active placement replaced");
        Reject<UnauthorizedAccessException>(() => workspace.Get("other", id));
        Reject<KeyNotFoundException>(() => workspace.Get("owner", Guid.NewGuid()));
        Reject<PlacementConflictException>(() => workspace.Result("owner", id));
        Reject<ArgumentException>(() => workspace.Submit("owner", id));
        var draft = new PlacementDraft([new("products.ts", 2, 2, "correctness", "boundary")], "Use a transaction.");
        Reject<UnauthorizedAccessException>(() => workspace.Save("other", id, draft));
        Reject<ArgumentException>(() => workspace.Save("owner", id, new([new("bad", 2, 2, "bug", "incorrect")], "")));
        workspace.Save("owner", id, draft);
        workspace = new PlacementWorkspace(path, clock);
        if (workspace.Get("owner", id).DesignResponse != draft.DesignResponse) throw new Exception("draft lost");
        Reject<UnauthorizedAccessException>(() => workspace.Submit("other", id));
        var result = workspace.Submit("owner", id);
        if (result is not { Status: "pending_design_review", Caught: 1, Total: 3, DesignScore: null, Recommendation: null } ||
            workspace.Submit("owner", id) != result || workspace.Result("owner", id) != result)
            throw new Exception("pending or replay mismatch");
        Reject<UnauthorizedAccessException>(() => workspace.Result("other", id));
        Reject<PlacementConflictException>(() => workspace.Save("owner", id, draft));
        clock.Now = clock.Now.AddDays(28).AddTicks(-1);
        Reject<PlacementUnavailableException>(() => workspace.Start("owner", "ts", "mid"));
        clock.Now = clock.Now.AddTicks(1);
        var retest = workspace.Start("owner", "ts", "mid");
        if (retest.FormId == placement.FormId) throw new Exception("retest repeated");
        workspace.Save("owner", retest.PlacementId, draft);
        workspace.Submit("owner", retest.PlacementId);
        clock.Now = clock.Now.AddDays(28);
        Reject<PlacementUnavailableException>(() => workspace.Start("owner", "ts", "junior"));
        var legacy = new SqlitePlacementAssignmentService(path, [new("dotnet-a", "dotnet", "junior")]);
        legacy.Assign("legacy", "dotnet", "junior");
        var csharp = workspace.Start("legacy", "dotnet", "mid");
        if (csharp.FormId != "dotnet-b" || csharp.File.Path != "Products.cs")
            throw new Exception("legacy form reused or .NET variant missing");
        workspace.Save("legacy", csharp.PlacementId,
            new([new("Products.cs", 4, 4, "correctness", "boundary")], "Use versioned writes."));
        if (workspace.Submit("legacy", csharp.PlacementId).Caught != 1)
            throw new Exception("unexpected .NET placement score");
        Console.WriteLine("PASS placement ownership, draft recovery, pending review, immutable replay, 28-day retest and exhaustion");
        Console.WriteLine("PASS SQLite member identity, sessions, reflection isolation and placement exposure survive reopen");
    }

    private static void Reject<T>(Action action) where T : Exception
    {
        try { action(); }
        catch (T) { return; }
        throw new Exception($"Expected {typeof(T).Name}");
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
