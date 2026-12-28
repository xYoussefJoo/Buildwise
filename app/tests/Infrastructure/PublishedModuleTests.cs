using System.Text.Json.Nodes;
using Buildwise.Application;
using Buildwise.Infrastructure;
using Buildwise.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

internal static class PublishedModuleTests
{
    public static void Check()
    {
        var provider = new EmbeddedPublishedModuleProvider();
        var published = provider.Published();
        if (!published.Select(item => item.ModuleSlug).SequenceEqual(["clean-code", "how-senior-engineers-review-code"]))
            throw new Exception("published module registry is incomplete or not ordinally ordered");
        if (published[0] is not { Version: 1, Title: "Clean Code: Order Discounts", Status: "published", Synthetic: true } ||
            published[1] is not { Version: 1, Title: "How Senior Engineers Review Code", Status: "published", Synthetic: true })
            throw new Exception("published module registry metadata is unsafe or incomplete");

        var v1 = published.Single(item => item.ModuleSlug == "clean-code");
        var v2Json = JsonNode.Parse(v1.Json)!;
        v2Json["version"] = 2;
        var v2 = new PublishedModule(v1.ModuleSlug, 2, v1.Title, "published", true,
            v2Json.ToJsonString(), v1.LessonIds);
        var withHistory = new EmbeddedPublishedModuleProvider([v1, v2]);
        if (withHistory.Current("clean-code")?.Version != 2 || withHistory.Get("clean-code", 1)?.Version != 1 ||
            withHistory.Get("clean-code", 2)?.Version != 2)
            throw new Exception("current version selection or historical lookup failed");

        var draft = v2 with { Status = "unpublished" };
        var withDraft = new EmbeddedPublishedModuleProvider([v1, draft]);
        if (withDraft.Current("clean-code")?.Version != 1 || withDraft.Get("clean-code", 2) is not null ||
            withDraft.Get("clean-code", 3) is not null || withDraft.Current("unknown") is not null)
            throw new Exception("unpublished or unknown content was available");

        Throws(() => new EmbeddedPublishedModuleProvider([v1, v1]), "duplicate module version accepted");
        Throws(() => new EmbeddedPublishedModuleProvider([v1 with { Version = 0 }]), "invalid module version accepted");
        Throws(() => new EmbeddedPublishedModuleProvider([v1 with { Title = " " }]), "missing module title accepted");
        Throws(() => new EmbeddedPublishedModuleProvider([v1 with { Status = "draft" }]), "unknown publication status accepted");
        Throws(() => new EmbeddedPublishedModuleProvider([v1 with { Json = "{}" }]), "malformed module metadata accepted");

        var challenge = SyntheticLearnerContent.Challenges().First();
        if (new SyntheticLearnerContent(withHistory).Resolve(challenge.StableId, challenge.Version,
                Buildwise.Domain.ContentKind.DailyDiff) is null)
            throw new Exception("historical challenge pin could not resolve after a newer version was published");
        CheckVersionedProgress(v1, v2);
        Console.WriteLine("PASS published module registry metadata, duplicate rejection, publication state and version history");
        Console.WriteLine("PASS member and version scoped module progress is idempotent and survives SQLite reopen");
    }

    private static void CheckVersionedProgress(PublishedModule v1, PublishedModule v2)
    {
        var path = Path.Combine(Path.GetTempPath(), $"buildwise-module-progress-{Guid.NewGuid():N}.db");
        try
        {
            using (var db = new BuildwiseDb(path)) db.Database.Migrate();
            var store = new SqliteModuleProgressStore(path);
            store.Set("member-one", v1, "clean-code-01", true);
            store.Set("member-one", v1, "clean-code-01", true);
            store.Set("member-one", v2, "clean-code-01", true);
            store.Set("member-two", v1, "clean-code-02", true);

            var reopened = new SqliteModuleProgressStore(path);
            if (!reopened.Get("member-one", v1).CompletedLessonIds.SequenceEqual(["clean-code-01"]) ||
                !reopened.Get("member-one", v2).CompletedLessonIds.SequenceEqual(["clean-code-01"]) ||
                !reopened.Get("member-two", v1).CompletedLessonIds.SequenceEqual(["clean-code-02"]) ||
                reopened.Get("member-two", v2).CompletedLessonIds.Count != 0)
                throw new Exception("progress leaked between members or versions, or did not persist after reopen");
        }
        finally
        {
            foreach (var suffix in new[] { "", "-shm", "-wal" }) File.Delete(path + suffix);
        }
    }

    private static void Throws(Action action, string message)
    {
        try { action(); }
        catch (InvalidOperationException) { return; }
        throw new Exception(message);
    }
}
