using Buildwise.Application;
using Buildwise.Infrastructure;
using Buildwise.Infrastructure.Identity;
using Buildwise.Application.Reflections;

var identity = new FixedCurrentMember("member-42");
if (identity.MemberId != "member-42") throw new Exception("identity did not expose member");
var store = new InMemoryReflectionStore();
var attempts = new InMemoryAttemptRepository();
var create = new CreateAttemptHandler(attempts, new SyntheticLearnerContent());
var request = new CreateAttemptRequest("sample", 1, "DailyDiff");
var own = create.Handle(request, identity.MemberId);
var foreign = create.Handle(request, "member-2");
var handler = new ReflectionHandler(store, identity, attempts);
var command = new SaveReflectionCommand(own.Id.ToString(), "correctness", "Missed validation", "Add a boundary test");
AssertRejected<UnauthorizedAccessException>(foreign.Id);
AssertRejected<KeyNotFoundException>(Guid.NewGuid());
AssertRejected<ResultUnavailableException>(own.Id);
new SubmitAttemptHandler(attempts, new SyntheticExpectedFindings()).Handle(own.Id, identity.MemberId, "submit", 0);
var saved = handler.Save(command);
if (saved.MemberId != identity.MemberId || saved.AttemptId != command.AttemptId) throw new Exception("reflection ownership was not recorded");
if (store.Get(identity.MemberId, command.AttemptId) != saved) throw new Exception("reflection was not persisted");
Console.WriteLine("PASS owned reflection saved, foreign and missing attempts rejected without writes");

void AssertRejected<T>(Guid attemptId) where T : Exception
{
    var id = attemptId.ToString();
    try { handler.Save(command with { AttemptId = id }); }
    catch (T)
    {
        if (store.Get(identity.MemberId, id) != null) throw new Exception("Rejected reflection persisted");
        return;
    }
    throw new Exception($"Expected {typeof(T).Name}");
}
