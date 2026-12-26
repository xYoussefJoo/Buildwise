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

var memory = new CreateAttemptHandler(repository).Handle(new("sample", 1, "DailyDiff"), "owner");
var editor = new UpdateDraftHandler(repository);
try
{
    editor.Handle(memory.Id, "owner", [new("a.ts",1,1,"bug","sample"), new("",2,2,"bug","invalid")]);
    throw new Exception("invalid batch accepted");
}
catch (ArgumentException) { }
if (repository.Get(memory.Id.ToString())!.Findings.Count != 0) throw new Exception("partial draft saved");
var submit = new SubmitAttemptHandler(repository, new SyntheticExpectedFindings());
submit.Handle(memory.Id, "owner", "first");
if (new GetAttemptResultHandler(repository).Handle(memory.Id, "owner").Missed != 2)
    throw new Exception("memory result missing");
var unknown = new CreateAttemptHandler(repository).Handle(new("sample", 2, "DailyDiff"), "owner");
try
{
    submit.Handle(unknown.Id, "owner", "first");
    throw new Exception("unknown version scored");
}
catch (ResultUnavailableException) { }
if (repository.Get(unknown.Id.ToString())!.SubmittedAt != null) throw new Exception("unknown version submitted");
Console.WriteLine("PASS memory batch rollback, result storage and unknown version rejection");

var path = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}.db");
try
{
    using (var db = new BuildwiseDb(path)) db.Database.Migrate();
    MemberTests.Check(path);
    var store = new SqliteAttemptRepository(path);
    var created = new CreateAttemptHandler(store).Handle(new("sample", 1, "DailyDiff"), "owner");
    var stale = store.Get(created.Id.ToString())!;
    new UpdateDraftHandler(store).Handle(created.Id, "owner", [new("a.ts",1,1,"bug","example")]);
    if (store.TrySave(stale, 0, null, null)) throw new Exception("stale draft overwrote changes");
    var keys = new SyntheticExpectedFindings();
    var first = new SubmitAttemptHandler(store, keys).Handle(created.Id, "owner", "retry");
    var reopened = new SqliteAttemptRepository(path);
    var replay = new SubmitAttemptHandler(reopened, keys).Handle(created.Id, "owner", "retry");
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
