using Buildwise.Application;
using Buildwise.Domain;
Projection.Check();
var repo = new FakeRepository();
var create = new CreateAttemptHandler(repo);
var attempt = create.Handle(new CreateAttemptRequest("dd-002-ts", 1, "DailyDiff"), "member-1");
var get = new GetOwnedAttemptHandler(repo);
Assert.Equal(attempt.Id, get.Handle(attempt.Id, "member-1").Id);
Assert.Throws<UnauthorizedAccessException>(() => get.Handle(attempt.Id, "member-2"));
Assert.Throws<KeyNotFoundException>(() => get.Handle(Guid.NewGuid(), "member-1"));
var draft = new UpdateDraftHandler(repo);
draft.Handle(attempt.Id, "member-1", new[] { new FindingRequest("src/a.ts", 2, 3, "correctness", "bad") });
var results = new GetAttemptResultHandler(repo);
Assert.Throws<ResultUnavailableException>(() => results.Handle(attempt.Id, "member-1"));
var keys = new SyntheticKeys();
var submit = new SubmitAttemptHandler(repo, keys);
var first = submit.Handle(attempt.Id, "member-1", "key-1");
Assert.Throws<UnauthorizedAccessException>(() => submit.Handle(attempt.Id, "member-2", "key-1"));
var second = submit.Handle(attempt.Id, "member-1", "key-1");
Assert.Equal("scoringpending", first.Status); Assert.Equal(System.Text.Json.JsonSerializer.Serialize(first), System.Text.Json.JsonSerializer.Serialize(second));
Assert.Throws<UnauthorizedAccessException>(() => results.Handle(attempt.Id, "member-2"));
Assert.Throws<KeyNotFoundException>(() => results.Handle(Guid.NewGuid(), "member-1"));
Assert.Equal(new ResultDto("review_pending", 1, 1, 0, true, null, null), results.Handle(attempt.Id, "member-1"));
submit.Handle(attempt.Id, "member-1", "another");
Assert.Equal(1, keys.Reads);
Assert.Throws<UnauthorizedAccessException>(() => draft.Handle(attempt.Id, "member-2", []));
Assert.Throws<ArgumentException>(() => draft.Handle(attempt.Id, "member-1", [new FindingRequest("", 1, 1, "bug", "x")]));
Console.WriteLine("PASS application ownership, draft, and idempotent submit");
sealed class SyntheticKeys : IExpectedFindings
{
    public int Reads { get; private set; }
    public IReadOnlyList<Buildwise.Application.Scoring.ExpectedFinding> Read(string id, int version, ContentKind kind)
    {
        Reads++;
        return [new("src/a.ts",2,3,"correctness","one"), new("b.ts",5,6,"bug","two")];
    }
}
sealed class FakeRepository : IAttemptStore
{
    private readonly Dictionary<string, Attempt> items = new();
    private ResultDto? result;
    public Attempt? Get(string id) => items.GetValueOrDefault(id);
    public void Add(Attempt attempt) => items.Add(attempt.Id, attempt);
    public ResultDto? Result(string id) => result;
    public bool TrySave(Attempt attempt, int priorCount, string? key, ResultDto? score)
    {
        items[attempt.Id] = attempt;
        result = score;
        return true;
    }
}
static class Assert { public static void Equal<T>(T a,T b){if(!EqualityComparer<T>.Default.Equals(a,b))throw new Exception($"Expected {a}, got {b}");} public static void Throws<T>(Action a) where T:Exception {try{a();}catch(T){return;}throw new Exception($"Expected {typeof(T).Name}");} }
