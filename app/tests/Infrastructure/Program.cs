using Buildwise.Application;
using Buildwise.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Buildwise.Domain;
using Buildwise.Infrastructure;

var content = new ContentVersion("dd-002-ts", 1, ContentKind.DailyDiff, Track.TypeScript, Level.Junior);
var attempt = Attempt.Start("attempt-1", "member-1", content);
var repository = new InMemoryAttemptRepository();
repository.Add(attempt);
if (!ReferenceEquals(repository.Get("attempt-1"), attempt)) throw new Exception("repository did not return the stored attempt");
if (repository.Get("missing") is not null) throw new Exception("repository returned a missing attempt");
Console.WriteLine("PASS repository stores and retrieves attempts by opaque ID");

CheckDrafts(repository);
var provider = new SyntheticLearnerContent();
PublishedModuleTests.Check();
var memory = new CreateAttemptHandler(repository, provider).Handle(new("sample", 1, "DailyDiff"), "owner");
var editor = new UpdateDraftHandler(repository, new SyntheticLearnerContent());
try
{
    editor.Handle(memory.Id, "owner", [new("a.ts",1,1,"bug","sample"), new("",2,2,"bug","invalid")], 0);
    throw new Exception("invalid batch accepted");
}
catch (ArgumentException) { }
if (repository.Get(memory.Id.ToString())!.Findings.Count != 0) throw new Exception("partial draft saved");
var submit = new SubmitAttemptHandler(repository, new SyntheticExpectedFindings());
submit.Handle(memory.Id, "owner", "first", 0);
if (new GetAttemptResultHandler(repository).Handle(memory.Id, "owner").Missed != 2)
    throw new Exception("memory result missing");
// Existing rows may predate pin validation. They must remain editable and never fall back to v1.
var unknown = Guid.NewGuid();
repository.Add(Attempt.Start(unknown.ToString(), "owner",
    new ContentVersion("sample", 2, ContentKind.DailyDiff, Track.TypeScript, Level.Junior)));
try
{
    new GetAttemptContentHandler(repository, provider).Handle(unknown, "owner");
    throw new Exception("unknown version resolved");
}
catch (ContentUnavailableException) { }
try
{
    submit.Handle(unknown, "owner", "first", 0);
    throw new Exception("unknown version scored");
}
catch (ResultUnavailableException) { }
if (repository.Get(unknown.ToString())!.SubmittedAt != null) throw new Exception("unknown version submitted");
Console.WriteLine("PASS memory batch rollback, result storage and unknown version rejection");

var path = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.db");
string legacyMemberId;
try
{
    using (var db = new BuildwiseDb(path))
    {
        db.Database.Migrate("20261226000100_InitialSlice");
        legacyMemberId = new SqliteMemberDirectory(path).GetOrCreate("legacy@example.invalid");
        db.Database.ExecuteSqlRaw("""
            INSERT INTO Attempts (Id, OwnerId, StableId, Version, Kind, StartedAt, Findings, FindingCount)
            VALUES ('10000000-0000-4000-8000-000000000002','legacy','sample',1,0,'2026-12-26 10:00:00+00:00','[]',0),
                   ('10000000-0000-4000-8000-000000000001','legacy','sample',1,0,'2026-12-26 09:00:00+00:00','[]',0)
            """);
        db.Database.Migrate();
    }
    MemberTests.Check(path);
    PublishingTests.Check(path);
    ReviewTests.Check(path);
    AnalyticsTests.Check(path);
    var store = new SqliteAttemptRepository(path);
    var old = store.ListDrafts("legacy", null, 20);
    if (old.Count != 2 || store.Get(old[0].Id.ToString())!.Ordinal != 2 ||
        store.Get(old[1].Id.ToString())!.Ordinal != 1) throw new Exception("upgrade lost attempt order");
    var legacyIdentity = new SqliteMemberDirectory(path).GetOrCreate("LEGACY@example.invalid");
    if (legacyIdentity != legacyMemberId ||
        new SqlitePasswordCredentialStore(path).TryCreate("legacy@example.invalid", "already-hashed") is not null)
        throw new Exception("upgrade lost or claimed a pre-existing member identity");
    Console.WriteLine("PASS password-account migration preserves legacy member IDs and blocks identity takeover");
    var submitLegacy = new SubmitAttemptHandler(store, new SyntheticExpectedFindings());
    foreach (var saved in old) submitLegacy.Handle(saved.Id, "legacy", "legacy", 0);
    var progress = new Progress(path).Read("legacy");
    if (progress.Attempts.Count != 2 || progress.SampleSize != 1 || progress.Total != 2)
        throw new Exception("retry inflated first-attempt evidence");
    Console.WriteLine("PASS BW-001 SQLite upgrade preserves draft order and excludes retries from progress");
    CheckDrafts(store);
    var created = new CreateAttemptHandler(store, provider).Handle(new("sample", 1, "DailyDiff"), "owner");
    var stale = store.Get(created.Id.ToString())!;
    new UpdateDraftHandler(store, new SyntheticLearnerContent()).Handle(created.Id, "owner", [new("a.ts",1,1,"bug","example")], 0);
    var recovered = new SqliteAttemptRepository(path);
    var summary = recovered.ListDrafts("owner", null, 20).Single();
    if (summary.Id != created.Id || recovered.Get(summary.Id.ToString())!.Findings.Single().Explanation != "example")
        throw new Exception("saved draft not recoverable after reopen");
    if (store.TrySave(stale, 0, null, null)) throw new Exception("stale draft overwrote changes");
    var keys = new SyntheticExpectedFindings();
    var first = new SubmitAttemptHandler(store, keys).Handle(created.Id, "owner", "retry", 1);
    var reopened = new SqliteAttemptRepository(path);
    if (reopened.ListDrafts("owner", null, 20).Count != 0) throw new Exception("submitted attempt listed as draft");
    var replay = new SubmitAttemptHandler(reopened, keys).Handle(created.Id, "owner", "retry", 1);
    if (first.SubmittedAt != replay.SubmittedAt || first.StartedAt != created.StartedAt ||
        replay.Findings.Count != 1 || reopened.Result(created.Id.ToString()) != new ResultDto("review_pending",1,1,0,true,null,null))
        throw new Exception("submission failed to round trip");
    try
    {
        new GetAttemptResultHandler(reopened).Handle(created.Id, "other");
        throw new Exception("cross-member access");
    }
    catch (UnauthorizedAccessException) { }
    Console.WriteLine("PASS fresh SQLite migration, stale draft rejection, result replay and ownership");
}
finally { File.Delete(path); }

static void CheckDrafts<T>(T store) where T : IAttemptStore, IDraftQueries
{
    const string owner = "draft-owner";
    var pin = new ContentVersion("sample", 1, ContentKind.DailyDiff, Track.TypeScript, Level.Junior);
    var time = DateTimeOffset.UnixEpoch.AddTicks(1234567);
    Guid Seed(string id, string member, DateTimeOffset started)
    {
        store.Add(Attempt.Restore(id, member, pin, started, [], null));
        return Guid.Parse(id);
    }

    var last = Seed("f0000000-0000-4000-8000-000000000000", owner, time);
    var first = Seed("a0000000-0000-4000-8000-000000000000", owner, time);
    var newer = Seed("b0000000-0000-4000-8000-000000000000", owner, time.AddTicks(1));
    var older = Seed("10000000-0000-4000-8000-000000000000", owner, time.AddTicks(-1));
    Seed("20000000-0000-4000-8000-000000000000", "foreign", time.AddDays(1));

    var page = store.ListDrafts(owner, null, 2);
    if (!page.Select(x => x.Id).SequenceEqual([newer, first]) ||
        page[1] != new DraftSummaryDto(first, "sample", 1, "DailyDiff", "draft", time))
        throw new Exception("draft ordering, projection or isolation incorrect");
    var cursor = new DraftPosition(page[1].StartedAt, page[1].Id);
    new SubmitAttemptHandler(store, new SyntheticExpectedFindings()).Handle(first, owner, "key", 0);
    if (!store.ListDrafts(owner, cursor, 2).Select(x => x.Id).SequenceEqual([last, older]) ||
        !store.ListDrafts(owner, null, 5).Select(x => x.Id).SequenceEqual([newer, last, older]))
        throw new Exception("cursor lost its position or exposed a submission");
    Console.WriteLine($"PASS {typeof(T).Name} owner draft isolation, precision, tie order and paging after submit");
}
