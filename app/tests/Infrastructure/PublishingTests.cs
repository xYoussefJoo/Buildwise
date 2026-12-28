using Buildwise.Application;
using Buildwise.Infrastructure;
using Buildwise.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

internal static class PublishingTests
{
    public static void Check(string path)
    {
        const string id = "pagination-dotnet-mid";
        var inventory = new SyntheticPublications(path);
        var items = inventory.List();
        if (items.Count != 5 || items.Any(x => x.Status != "published" || x.Version != 1))
            throw new Exception("Unexpected synthetic inventory");

        var attempts = new InMemoryAttemptRepository();
        var create = new CreateAttemptHandler(attempts, inventory);
        var request = new CreateAttemptRequest(id, 1, "dailyDiff");
        var existing = create.Handle(request, "learner");
        var read = new GetAttemptContentHandler(attempts, inventory);
        var before = read.Handle(existing.Id, "learner");

        Reject<KeyNotFoundException>(() => inventory.Change("admin", "unknown", "import"));
        Reject<PublicationConflictException>(() => inventory.Change("admin", id, "import"));
        if (inventory.Change("admin", id, "unpublish").Status != "unpublished")
            throw new Exception("Unpublish unavailable");
        Reject<ArgumentException>(() => create.Handle(request, "learner"));
        Reject<PublicationConflictException>(() => inventory.Change("admin", id, "publish"));
        var reopened = new SyntheticPublications(path);
        if (reopened.List().Single(x => x.StableId == id).Status != "unpublished")
            throw new Exception("Publication state did not persist");
        if (reopened.Change("admin", id, "import").Status != "draft")
            throw new Exception("Import must be staged");
        Reject<PublicationConflictException>(() => inventory.Change("admin", id, "publish"));
        if (reopened.Change("admin", id, "approve").Status != "approved")
            throw new Exception("Failed to approve");
        Reject<ArgumentException>(() => create.Handle(request, "learner"));
        var pinned = read.Handle(existing.Id, "learner");
        if (!before.Files.SequenceEqual(pinned.Files) || before.Version != pinned.Version)
            throw new Exception("Existing attempt lost its pinned content");
        if (inventory.Change("admin", id, "publish").Status != "published")
            throw new Exception("Failed to publish");
        create.Handle(request, "learner");
        using var db = new BuildwiseDb(path);
        var actions = db.Database.SqlQuery<string>($"""
            SELECT Action AS Value FROM PublicationEvents
            WHERE StableId = {id} AND Version = 1 AND Actor = 'admin' ORDER BY Id
            """).ToArray();
        if (!actions.SequenceEqual(["unpublish", "import", "approve", "publish"]))
            throw new Exception("Publication audit missing or invalid");
        Console.WriteLine("PASS synthetic publication workflow, restart, approval gate, audit and preserved attempt pins");
    }

    private static void Reject<T>(Action action) where T : Exception
    {
        try { action(); }
        catch (T) { return; }
        throw new Exception($"Expected {typeof(T).Name}");
    }
}
