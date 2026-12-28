using Buildwise.Application;
using Buildwise.Domain;
Projection.Check();
var repo = new FakeRepository();
var provider = new FakeContent();
var create = new CreateAttemptHandler(repo, provider);
foreach (var kind in new[] { "0", "DailyDiff,DailyDiff", "Scenario", "Placement", " DailyDiff" })
    Assert.Throws<ArgumentException>(() => create.Handle(new("sample", 1, kind), "member-1"));
Assert.Throws<ArgumentException>(() => create.Handle(new("sample", 2, "DailyDiff"), "member-1"));
Assert.Throws<ArgumentException>(() => create.Handle(new("unknown", 1, "DailyDiff"), "member-1"));
Assert.Equal(0, repo.Count);
var attempt = create.Handle(new("sample", 1, "dailyDiff"), "member-1");
Assert.Equal("DailyDiff", attempt.Kind);
var content = new GetAttemptContentHandler(repo, provider);
var reads = provider.Reads;
Assert.Throws<UnauthorizedAccessException>(() => content.Handle(attempt.Id, "member-2"));
Assert.Throws<KeyNotFoundException>(() => content.Handle(Guid.NewGuid(), "member-1"));
Assert.Equal(reads, provider.Reads);
Assert.Equal("sample", content.Handle(attempt.Id, "member-1").StableId);
var legacy = Guid.NewGuid();
repo.Add(Attempt.Start(legacy.ToString(), "member-1", new("sample", 2, ContentKind.DailyDiff, Track.TypeScript, Level.Junior)));
Assert.Throws<ContentUnavailableException>(() => content.Handle(legacy, "member-1"));
Assert.Equal(2, repo.Get(legacy.ToString())!.ContentVersion);
Console.WriteLine("PASS creation rejects unsupported pins before insert and content checks ownership before lookup");
var get = new GetOwnedAttemptHandler(repo);
Assert.Equal(attempt.Id, get.Handle(attempt.Id, "member-1").Id);
Assert.Throws<UnauthorizedAccessException>(() => get.Handle(attempt.Id, "member-2"));
Assert.Throws<KeyNotFoundException>(() => get.Handle(Guid.NewGuid(), "member-1"));
var draft = new UpdateDraftHandler(repo, provider);
draft.Handle(attempt.Id, "member-1", new[] { new FindingRequest("src/a.ts", 2, 3, "correctness", "bad") }, 0);
Assert.Throws<AttemptConflictException>(() => draft.Handle(attempt.Id, "member-1", [], 0, true));
Assert.Equal(0, draft.Handle(attempt.Id, "member-1", [], 1, true).Findings.Count);
var latestDraft = draft.Handle(attempt.Id, "member-1", [new("src/a.ts", 2, 3, "correctness", "bad")], 2, true);
var results = new GetAttemptResultHandler(repo);
Assert.Throws<ResultUnavailableException>(() => results.Handle(attempt.Id, "member-1"));
var keys = new SyntheticKeys();
var submit = new SubmitAttemptHandler(repo, keys);
var first = submit.Handle(attempt.Id, "member-1", "key-1", latestDraft.Revision);
Assert.Equal(1, content.Handle(attempt.Id, "member-1").Version);
Assert.Throws<UnauthorizedAccessException>(() => submit.Handle(attempt.Id, "member-2", "key-1", latestDraft.Revision));
var second = submit.Handle(attempt.Id, "member-1", "key-1", latestDraft.Revision);
Assert.Equal("scoringpending", first.Status); Assert.Equal(System.Text.Json.JsonSerializer.Serialize(first), System.Text.Json.JsonSerializer.Serialize(second));
Assert.Throws<UnauthorizedAccessException>(() => results.Handle(attempt.Id, "member-2"));
Assert.Throws<KeyNotFoundException>(() => results.Handle(Guid.NewGuid(), "member-1"));
Assert.Equal(new ResultDto("review_pending", 1, 1, 0, true, null, null), results.Handle(attempt.Id, "member-1"));
submit.Handle(attempt.Id, "member-1", "another", 2);
Assert.Equal(1, keys.Reads);
Assert.Throws<UnauthorizedAccessException>(() => draft.Handle(attempt.Id, "member-2", []));
Assert.Throws<AttemptConflictException>(() => draft.Handle(attempt.Id, "member-1", [new FindingRequest("", 1, 1, "bug", "x")], 2));
Assert.Throws<ArgumentException>(() => draft.Handle(attempt.Id, "member-1", [], null));
Assert.Throws<ArgumentException>(() => submit.Handle(attempt.Id, "member-1", "missing-revision"));
Console.WriteLine("PASS application ownership, draft, and idempotent submit");
sealed class FakeContent : ILearnerContentProvider
{
    public int Reads { get; private set; }
    public LearnerContent? Resolve(string stableId, int version, ContentKind kind)
    {
        Reads++;
        if ((stableId, version, kind) != ("sample", 1, ContentKind.DailyDiff)) return null;
        return new(new(stableId, version, kind, Track.TypeScript, Level.Junior),
            new(stableId, version, "dailyDiff", "ts", "junior", "sample", "Title", "Brief", [new("src/a.ts","ts","+a\n+b\n+c")], [5], "published"));
    }
}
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
    public int Count => items.Count;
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
