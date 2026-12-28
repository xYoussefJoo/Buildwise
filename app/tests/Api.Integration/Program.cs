using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

var output = new DirectoryInfo(AppContext.BaseDirectory);
var api = Path.GetFullPath($"../../../../../src/Api/bin/{output.Parent!.Name}/net10.0/Buildwise.Api.dll", output.FullName);
var sink = Path.GetTempFileName();
var database = sink + ".db";
var start = new ProcessStartInfo("dotnet")
{
    ArgumentList = { api, "--urls", "http://127.0.0.1:0" },
    UseShellExecute = false,
    RedirectStandardOutput = true
};
start.Environment["BUILDWISE_TEST_LINK_SINK"] = sink;
start.Environment["BUILDWISE_TEST_INVITES"] = "one@example.invalid,two@example.invalid,review@example.invalid,admin@example.invalid";
start.Environment["BUILDWISE_TEST_ADMINS"] = "admin@example.invalid";
start.Environment["BUILDWISE_TEST_REVIEWERS"] = "review@example.invalid";
start.Environment["BUILDWISE_DB_PATH"] = database;
start.Environment["Logging__LogLevel__Microsoft.Hosting.Lifetime"] = "Information";
Process? server = null;
async Task<Uri> StartServer()
{
    var listening = new TaskCompletionSource<Uri>(TaskCreationOptions.RunContinuationsAsynchronously);
    server = Process.Start(start) ?? throw new Exception("API failed to start");
    server.OutputDataReceived += (_, e) =>
    {
        const string marker = "Now listening on: ";
        if (e.Data?.Trim() is string line && line.StartsWith(marker))
            listening.TrySetResult(new Uri(line[marker.Length..]));
    };
    server.BeginOutputReadLine();
    return await listening.Task.WaitAsync(TimeSpan.FromSeconds(20));
}

async Task StopServer()
{
    if (server is null) return;
    if (!server.HasExited) server.Kill();
    await server.WaitForExitAsync();
    server.Dispose();
    server = null;
}

try
{
    var address = await StartServer();
    var ownerCookies = new CookieContainer();
    var otherCookies = new CookieContainer();
    HttpClient Client(CookieContainer? cookies = null) =>
        new(new HttpClientHandler { UseProxy = false, CookieContainer = cookies ?? new() })
            { BaseAddress = address, Timeout = TimeSpan.FromSeconds(10) };
    using var guest = Client();
    using var owner = Client(ownerCookies);
    using var other = Client(otherCookies);
    const string root = "/api/v1";
    const string attempts = root + "/attempts";
    const string auth = root + "/auth";
    const string placements = root + "/placements/start";
    var placement = new { track = "ts", level = "junior" };
    await Expect(guest.GetAsync("/health"), 200);
    var denied = await Expect(guest.PostAsJsonAsync(placements, placement), 401);
    var error = await denied.Content.ReadFromJsonAsync<JsonElement>();
    Check(error.GetProperty("code").GetString() == "unauthenticated" && !string.IsNullOrEmpty(error.GetProperty("detail").GetString()), "401 body");
    guest.DefaultRequestHeaders.Authorization = new("Bearer", "invalid");
    await Expect(guest.PostAsJsonAsync(placements, placement), 401);

    async Task<string> Login(HttpClient client, string email)
    {
        await Expect(client.PostAsJsonAsync(auth + "/request-link", new { email }), 200);
        var token = File.ReadAllText(sink).Trim();
        Check(token.Length > 0, "test sink");
        var result = await Expect(client.PostAsJsonAsync(auth + "/consume-link", new { token }), 200);
        var cookie = result.Headers.GetValues("Set-Cookie").Single().ToLowerInvariant();
        Check(cookie.StartsWith("bw_session=") && cookie.Contains("httponly") && cookie.Contains("samesite=strict"), "cookie flags");
        await Expect(client.PostAsJsonAsync(auth + "/consume-link", new { token }), 400);
        return await Field(result, "sessionId");
    }

    await Expect(guest.PostAsJsonAsync(auth + "/request-link", new { email = "outside@example.invalid" }), 200);
    Check(File.ReadAllText(sink).Length == 0, "uninvited link issued");
    var session = await Login(owner, "one@example.invalid");
    var second = await Login(other, "two@example.invalid");
    const string adminRoot = root + "/admin";
    await Expect(owner.GetAsync(adminRoot + "/reviews"), 403);
    await Expect(owner.GetAsync(adminRoot + "/content"), 403);
    await Expect(owner.PatchAsJsonAsync(root + "/me/preferences", new { role = "admin" }), 400);
    guest.DefaultRequestHeaders.Authorization = new("Bearer", second);
    async Task<JsonElement> Json(Task<HttpResponseMessage> request) =>
        await (await Expect(request, 200)).Content.ReadFromJsonAsync<JsonElement>();
    var preferences = new { track = "ts", level = "junior", goal = "Practice review" };
    await Expect(owner.PatchAsJsonAsync(root + "/me/preferences", preferences), 200);
    foreach (var purpose in new[] { "contentReuse", "claudeScoring" })
        await Expect(owner.PostAsJsonAsync(root + "/me/consents", new { purpose, policyVersion = "v1", granted = false }), 200);
    Check((await Json(owner.GetAsync(root + "/me"))).GetProperty("status").GetString() == "active", "profile incomplete");
    Check((await Json(other.GetAsync(root + "/me"))).GetProperty("status").GetString() == "onboarding", "foreign profile");
    async Task<string> Form(HttpClient client) => await Field(await Expect(client.PostAsJsonAsync(placements, placement), 200), "placementId");
    var first = await Form(owner);
    var independent = await Form(guest);
    Check(first != independent && first == await Form(owner), "independent placement resume");
    var baseline = $"{root}/placements/{first}";
    await Expect(other.GetAsync(baseline), 403);
    await Expect(owner.GetAsync(baseline + "/result"), 409);
    await Expect(owner.PutAsJsonAsync(baseline + "/draft", new { findings = Array.Empty<object>(), designResponse = "Check product behavior." }), 200);
    await Expect(owner.PostAsync(baseline + "/submit", null), 200);
    var placementResult = await Json(owner.GetAsync(baseline + "/result"));
    Check(placementResult.GetProperty("status").GetString() == "pending_design_review" &&
        placementResult.GetProperty("designScore").ValueKind == JsonValueKind.Null &&
        placementResult.GetProperty("recommendation").ValueKind == JsonValueKind.Null, "premature recommendation");
    await Expect(owner.PostAsJsonAsync(placements, placement), 422);
    await Expect(owner.GetAsync(root + "/catalog"), 200);
    await Expect(owner.GetAsync(root + "/modules/how-senior-engineers-review-code"), 200);
    using var anonymous = Client();
    await Expect(anonymous.GetAsync(root + "/modules/clean-code/progress?version=1"), 401);
    var cleanCode = await Json(owner.GetAsync(root + "/modules/clean-code"));
    Check(cleanCode.GetProperty("schemaVersion").GetInt32() == 1 &&
        cleanCode.GetProperty("moduleSlug").GetString() == "clean-code" &&
        cleanCode.GetProperty("lessons").GetArrayLength() == 10, "published clean-code module contract");
    await Expect(owner.GetAsync(root + "/modules/clean-code/progress?version=2"), 404);
    await Expect(owner.PutAsJsonAsync(root + "/modules/clean-code/lessons/unknown/completion", new { version = 1, completed = true }), 404);
    var moduleProgressPath = root + "/modules/clean-code/progress?version=1";
    var emptyModuleProgress = await Json(owner.GetAsync(moduleProgressPath));
    Check(emptyModuleProgress.GetProperty("completedLessonIds").GetArrayLength() == 0, "empty lesson progress");
    await Expect(owner.PutAsJsonAsync(root + "/modules/clean-code/lessons/clean-code-01/completion", new { version = 1, completed = true }), 200);
    Check((await Json(other.GetAsync(moduleProgressPath))).GetProperty("completedLessonIds").GetArrayLength() == 0, "foreign module progress");
    await Expect(owner.GetAsync(root + "/exercises?track=go"), 400);
    Check((await Json(owner.GetAsync(root + "/progress"))).GetProperty("sampleSize").GetInt32() == 0, "fabricated progress");
    var sample = new { contentStableId = "sample", contentVersion = 1, kind = "DailyDiff" };
    var created = await Expect(owner.PostAsJsonAsync(attempts, sample), 201);
    var id = await Field(created, "id");
    var path = $"{attempts}/{id}";
    var resultPath = path + "/result";
    const string drafts = root + "/me/attempts?status=draft";
    async Task<JsonElement> ReadWorkspace(HttpClient client, string url)
    {
        var response = await Expect(client.GetAsync(url), 200);
        Check(response.Headers.CacheControl?.NoStore == true, "workspace cache policy");
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }
    var content = await ReadWorkspace(owner, path + "/content");
    CheckFields(content, "stableId", "version", "type", "track", "level", "moduleSlug",
        "title", "brief", "files", "estimatedMinutes", "status");
    Check(content.GetProperty("stableId").GetString() == "sample" &&
        content.GetProperty("version").GetInt32() == 1 && content.GetProperty("files").GetArrayLength() == 2, "pin");
    foreach (var file in content.GetProperty("files").EnumerateArray()) CheckFields(file, "path", "language", "diff");
    await Expect(other.GetAsync(path + "/content"), 403);
    await Expect(owner.GetAsync($"{attempts}/{Guid.NewGuid()}/content"), 404);
    Check((await ReadWorkspace(other, drafts)).GetProperty("items").GetArrayLength() == 0, "foreign draft listed");
    foreach (var query in new[] { "", "?status=submitted", "?status=draft&ownerId=x", "?status=draft&cursor=bad" })
        await Expect(owner.GetAsync(root + "/me/attempts" + query), 400);
    await Expect(owner.PostAsJsonAsync(attempts, sample with { contentVersion = 2 }), 400);
    await Expect(owner.PostAsJsonAsync(attempts, sample with { kind = "0" }), 400);
    await Expect(owner.GetAsync(resultPath), 409);
    var draft = new { findings = new[]
    {
        new { file = "a.ts", fromLine = 1, toLine = 1, category = "bug", explanation = "sample" },
        new { file = "b.ts", fromLine = 1, toLine = 1, category = "other", explanation = "extra" }
    } };
    var submit = new { idempotencyKey = "test" };
    Task<HttpResponseMessage> Reflect(HttpClient client, string attemptId) =>
        client.PostAsJsonAsync(root + "/reflections", new { attemptId, missedCategory = "bug", why = "sample", nextAction = "check" });
    var missing = Guid.NewGuid().ToString();
    await Expect(owner.GetAsync($"{attempts}/{missing}"), 404);
    await Expect(owner.GetAsync($"{attempts}/{missing}/result"), 404);
    await Expect(Reflect(owner, missing), 404);
    await Expect(guest.GetAsync(path), 403);
    await Expect(other.PutAsJsonAsync(path + "/draft", new { draft.findings, revision = 0 }), 403);
    await Expect(other.PostAsJsonAsync(path + "/submit", new { submit.idempotencyKey, revision = 0 }), 403);
    await Expect(Reflect(other, id), 403);
    owner.DefaultRequestHeaders.Authorization = new("Bearer", "invalid");
    await Expect(owner.GetAsync(path), 401);
    owner.DefaultRequestHeaders.Authorization = null;
    await Expect(owner.GetAsync(path), 200);
    await Expect(Reflect(owner, id), 409);
    await Expect(owner.PutAsJsonAsync(path + "/draft", new { findings = draft.findings, revision = (int?)null }), 400);
    await Expect(owner.PostAsJsonAsync(path + "/submit", new { idempotencyKey = "missing" }), 400);
    await Expect(owner.PostAsJsonAsync(path + "/submit", new { idempotencyKey = "null", revision = (int?)null }), 400);
    await Expect(owner.PutAsJsonAsync(path + "/draft", new { findings = new[] { draft.findings[0] }, revision = 0 }), 200);
    var currentForReplace = (await ReadWorkspace(owner, path)).GetProperty("revision").GetInt32();
    Check(currentForReplace == 1, "revision zero save");
    await Expect(owner.PutAsJsonAsync(path + "/draft", new { findings = new[] { draft.findings[1] }, revision = 0 }), 409);
    currentForReplace = (await Json(owner.PutAsJsonAsync(path + "/draft", new { findings = new[] { draft.findings[1] }, revision = currentForReplace }))).GetProperty("revision").GetInt32();
    await Expect(owner.PutAsJsonAsync(path + "/draft", new { findings = new[] { draft.findings[0] with { file = "unknown" }, draft.findings[1] }, revision = currentForReplace }), 400);
    var savedDraft = await Json(owner.PutAsJsonAsync(path + "/draft", new { draft.findings, revision = currentForReplace, replace = true }));
    var revision = savedDraft.GetProperty("revision").GetInt32();
    Check(revision == currentForReplace + 1, "replacement revision");
    var replacement = new { findings = draft.findings, revision, replace = true };
    await Expect(owner.PutAsJsonAsync(path + "/draft", replacement), 200);
    await Expect(owner.PutAsJsonAsync(path + "/draft", replacement), 409);
    await Expect(owner.PostAsJsonAsync(path + "/submit", new { idempotencyKey = "stale", revision }), 409);
    var current = await ReadWorkspace(owner, path);
    var latestRevision = current.GetProperty("revision").GetInt32();
    Check(latestRevision == revision + 1, "revision increment");
    await Expect(other.PostAsJsonAsync(path + "/submit", new { idempotencyKey = "foreign", revision = latestRevision }), 403);
    async Task<string> Submit(HttpClient client) =>
        await (await Expect(client.PostAsJsonAsync(path + "/submit", new { submit.idempotencyKey, revision = latestRevision }), 200)).Content.ReadAsStringAsync();
    async Task<string> Result(HttpClient client) =>
        await (await Expect(client.GetAsync(resultPath), 200)).Content.ReadAsStringAsync();
    var submitted = await Submit(owner);
    var scored = await Result(owner);
    var score = JsonSerializer.Deserialize<JsonElement>(scored);
    CheckFields(score, "status", "caught", "missed", "falseAlarms", "humanReviewPending", "qualitativeScores", "explanationScores");
    Check(score.GetProperty("status").GetString() == "review_pending"
        && score.GetProperty("caught").GetInt32() == 1 && score.GetProperty("missed").GetInt32() == 1
        && score.GetProperty("falseAlarms").GetInt32() == 1 && score.GetProperty("humanReviewPending").GetBoolean()
        && score.GetProperty("qualitativeScores").ValueKind == JsonValueKind.Null
        && score.GetProperty("explanationScores").ValueKind == JsonValueKind.Null, "deterministic pending result");
    Check(await Submit(owner) == submitted && await Result(owner) == scored, "submit replay");
    await Expect(owner.PutAsJsonAsync(path + "/draft", new { findings = draft.findings }), 400);
    await Expect(owner.PostAsJsonAsync(path + "/submit", submit), 400);
    await Expect(owner.PostAsJsonAsync(path + "/submit", new { submit.idempotencyKey, revision = latestRevision - 1 }), 200);
    Check((await ReadWorkspace(owner, drafts)).GetProperty("items").GetArrayLength() == 0, "submitted draft listed");
    Check((await ReadWorkspace(owner, path + "/content")).GetRawText() == content.GetRawText(), "pin changed");
    await Expect(other.GetAsync(resultPath), 403);
    await Expect(other.PostAsJsonAsync(path + "/submit", new { submit.idempotencyKey, revision = latestRevision }), 403);
    var receipt = await (await Expect(Reflect(owner, id), 200)).Content.ReadFromJsonAsync<JsonElement>();
    CheckFields(receipt, "attemptId", "savedAt");
    Check(receipt.GetProperty("attemptId").GetString() == id, "reflection receipt");
    await Expect(Reflect(other, id), 403);
    var progress = await Json(owner.GetAsync(root + "/progress"));
    Check(progress.GetProperty("sampleSize").GetInt32() == 1 && progress.GetProperty("reflectionCount").GetInt32() == 1, "missing progress");
    Check(progress.GetProperty("placements").EnumerateArray().Single().GetProperty("designScore").ValueKind == JsonValueKind.Null, "fabricated design");
    var mistake = (await Json(owner.GetAsync(root + "/mistakes"))).GetProperty("items").EnumerateArray().Single();
    CheckFields(mistake, "attemptId", "category", "nextAction", "savedAt");
    Check((await Json(other.GetAsync(root + "/mistakes"))).GetProperty("items").GetArrayLength() == 0, "foreign reflection");
    Check((await Json(other.GetAsync(root + "/progress"))).GetProperty("sampleSize").GetInt32() == 0, "foreign progress");
    var otherId = await Field(await Expect(other.PostAsJsonAsync(attempts, sample), 201), "id");
    var otherPath = $"{attempts}/{otherId}";
    await Expect(other.PostAsJsonAsync(otherPath + "/submit", new { submit.idempotencyKey, revision = 0 }), 200);
    var otherResult = await Expect(other.GetAsync(otherPath + "/result"), 200);
    var emptyScore = await otherResult.Content.ReadFromJsonAsync<JsonElement>();
    Check(emptyScore.GetProperty("caught").GetInt32() == 0 && emptyScore.GetProperty("missed").GetInt32() == 2
        && emptyScore.GetProperty("falseAlarms").GetInt32() == 0, "same key, independent empty submission");
    await Expect(owner.GetAsync(otherPath + "/result"), 403);
    await Expect(Reflect(owner, otherId), 403);
    guest.DefaultRequestHeaders.Authorization = new("Bearer", session);
    await Expect(guest.GetAsync(path), 200);
    var savedId = await Field(await Expect(owner.PostAsJsonAsync(attempts, sample), 201), "id");
    await Expect(owner.PutAsJsonAsync($"{attempts}/{savedId}/draft", new { draft.findings, revision = 0 }), 200);
    await StopServer();
    Check(File.Exists(database), "SQLite database missing");
    address = await StartServer();
    using var resumedOwner = Client(ownerCookies);
    using var resumedOther = Client(otherCookies);
    using var resumedGuest = Client();
    await Expect(resumedGuest.GetAsync(resultPath), 401);
    await Expect(resumedGuest.GetAsync(drafts), 401);
    await Expect(resumedGuest.GetAsync(path + "/content"), 401);
    Check((await Json(resumedOwner.GetAsync(moduleProgressPath))).GetProperty("completedLessonIds").EnumerateArray()
        .Single().GetString() == "clean-code-01", "lost module progress on restart");
    var page = await ReadWorkspace(resumedOwner, drafts);
    CheckFields(page, "items", "nextCursor", "hasMore");
    var item = page.GetProperty("items").EnumerateArray().Single();
    CheckFields(item, "id", "contentStableId", "contentVersion", "kind", "status", "startedAt");
    Check(item.GetProperty("id").GetString() == savedId, "lost draft on restart");
    var restored = await ReadWorkspace(resumedOwner, $"{attempts}/{savedId}");
    Check(restored.GetProperty("findings").GetArrayLength() == 2, "lost findings");
    Check((await ReadWorkspace(resumedOwner, $"{attempts}/{savedId}/content")).GetRawText() ==
        content.GetRawText(), "lost pinned content");
    Console.WriteLine("PASS owner-only content and draft discovery, pin validation, SQLite draft recovery");
    var createdIds = new HashSet<string> { savedId };
    for (var i = 0; i < 20; i++)
        createdIds.Add(await Field(await Expect(resumedOwner.PostAsJsonAsync(attempts, sample), 201), "id"));
    var firstPage = await ReadWorkspace(resumedOwner, drafts);
    Check(firstPage.GetProperty("items").GetArrayLength() == 20 && firstPage.GetProperty("hasMore").GetBoolean(), "page limit");
    var next = drafts + "&cursor=" + Uri.EscapeDataString(firstPage.GetProperty("nextCursor").GetString()!);
    await Expect(resumedOther.GetAsync(next), 400);
    await Expect(resumedOwner.GetAsync(next + "XX"), 400);
    var lastPage = await ReadWorkspace(resumedOwner, next);
    Check(!lastPage.GetProperty("hasMore").GetBoolean() && lastPage.GetProperty("nextCursor").ValueKind == JsonValueKind.Null,
        "terminal cursor");
    foreach (var part in new[] { firstPage, lastPage })
        foreach (var row in part.GetProperty("items").EnumerateArray())
            Check(createdIds.Remove(row.GetProperty("id").GetString()!), "unexpected or duplicate draft");
    Check(createdIds.Count == 0, "missing paged draft");
    Console.WriteLine("PASS owner-bound pagination across 21 drafts and invalid cursor rejection");
    Check(await Result(resumedOwner) == scored && await Submit(resumedOwner) == submitted, "restart result and submit replay");
    Check(await Form(resumedOther) == independent, "restart placement exposure");
    Check((await Json(resumedOwner.GetAsync(root + "/me"))).GetProperty("track").GetString() == "ts", "lost preferences");
    await Expect(resumedOwner.GetAsync(baseline + "/result"), 200);
    foreach (var track in new[] { "ts", "dotnet" })
    foreach (var level in new[] { "junior", "mid" })
    {
        var list = await Json(resumedOwner.GetAsync($"{root}/exercises?track={track}&level={level}"));
        var pin = list.GetProperty("items").EnumerateArray().Single().GetProperty("stableId").GetString();
        var practice = await Field(await Expect(resumedOwner.PostAsJsonAsync(attempts,
            new { contentStableId = pin, contentVersion = 1, kind = "dailyDiff" }), 201), "id");
        var url = $"{attempts}/{practice}";
        var exercise = await ReadWorkspace(resumedOwner, url + "/content");
        Check(exercise.GetProperty("track").GetString() == track && exercise.GetProperty("level").GetString() == level, "variant");
        var file = exercise.GetProperty("files")[0].GetProperty("path").GetString();
        var variantDraft = await Json(resumedOwner.PutAsJsonAsync(url + "/draft", new { findings = new[] {
            new { file, fromLine = 2, toLine = 3, category = "bug", explanation = "Test equal prices across pages." } }, revision = 0 }));
        var variantRevision = variantDraft.GetProperty("revision").GetInt32();
        await Expect(resumedOwner.PostAsJsonAsync(url + "/submit", new { submit.idempotencyKey, revision = variantRevision }), 200);
        Check((await Json(resumedOwner.GetAsync(url + "/result"))).GetProperty("caught").GetInt32() == 1, "variant scoring");
    }
    foreach (var (stableId, track, level, file) in new[]
    {
        ("clean-code-order-discount-ts-junior", "ts", "junior", "src/discount.ts"),
        ("clean-code-order-discount-ts-mid", "ts", "mid", "src/discount.ts"),
        ("clean-code-order-discount-dotnet-junior", "dotnet", "junior", "src/Discount.cs"),
        ("clean-code-order-discount-dotnet-mid", "dotnet", "mid", "src/Discount.cs")
    })
    {
        var challengeId = await Field(await Expect(resumedOwner.PostAsJsonAsync(attempts,
            new { contentStableId = stableId, contentVersion = 1, kind = "dailyDiff" }), 201), "id");
        var challengeUrl = $"{attempts}/{challengeId}";
        var challengeContent = await ReadWorkspace(resumedOwner, challengeUrl + "/content");
        Check(challengeContent.GetProperty("track").GetString() == track &&
            challengeContent.GetProperty("level").GetString() == level &&
            challengeContent.GetProperty("files")[0].GetProperty("path").GetString() == file,
            "versioned module challenge variant");
        var saved = await Json(resumedOwner.PutAsJsonAsync(challengeUrl + "/draft", new { findings = new[] {
            new { file, fromLine = 2, toLine = 2, category = "bug", explanation = "The threshold excludes exactly $100." } }, revision = 0 }));
        await Expect(resumedOwner.PostAsJsonAsync(challengeUrl + "/submit", new { idempotencyKey = submit.idempotencyKey, revision = saved.GetProperty("revision").GetInt32() }), 200);
        Check((await Json(resumedOwner.GetAsync(challengeUrl + "/result"))).GetProperty("caught").GetInt32() == 1,
            "module challenge expected finding remains server-side and scores");
    }
    Console.WriteLine("PASS invite, profile, placement resume, pending result, four lesson variants, draft revisions, reflection and progress");
    using var reviewer = Client();
    using var admin = Client();
    await Login(reviewer, "review@example.invalid");
    await Login(admin, "admin@example.invalid");
    Check(await Field(await Expect(reviewer.GetAsync(root + "/me"), 200), "role") == "reviewer", "reviewer role");
    Check(await Field(await Expect(admin.GetAsync(root + "/me"), 200), "role") == "admin", "admin role");
    await Expect(reviewer.GetAsync(adminRoot + "/content"), 403);
    var queue = (await Json(reviewer.GetAsync(adminRoot + "/reviews"))).GetProperty("items");
    Check(queue.EnumerateArray().Any(row => row.GetProperty("id").GetString() == id), "missing review");
    var grade = new { score = 2, feedback = "Good reasoning.", reason = "Rubric v1" };
    var mark = $"{adminRoot}/reviews/{id}/score";
    await Expect(resumedOwner.PostAsJsonAsync(mark, grade), 403);
    await Expect(reviewer.PostAsJsonAsync(mark, grade with { score = 3 }), 400);
    await Expect(reviewer.PostAsJsonAsync(mark, grade), 200);
    var final = await Json(resumedOwner.GetAsync(resultPath));
    Check(final.GetProperty("status").GetString() == "scored" && final.GetProperty("caught").GetInt32() == 1 &&
        final.GetProperty("feedback").GetString() == grade.feedback &&
        !final.TryGetProperty("reason", out _) && !final.TryGetProperty("reviewerId", out _), "review projection");
    await Expect(reviewer.PostAsJsonAsync($"{adminRoot}/reviews/{first}/score", grade with { score = 8 }), 200);
    var finalPlacement = await Json(resumedOwner.GetAsync(baseline + "/result"));
    Check(finalPlacement.GetProperty("designScore").GetInt32() == 8 &&
        finalPlacement.GetProperty("recommendation").GetString() == "junior", "placement threshold");
    var gradedHistory = await Json(resumedOwner.GetAsync(root + "/progress"));
    Check(gradedHistory.GetProperty("placements")[0].GetProperty("designScore").GetInt32() == 8, "missing grade");
    await Expect(admin.GetAsync(adminRoot + "/content"), 200);
    var manage = adminRoot + "/content/sample";
    await Expect(reviewer.PostAsync(manage + "/unpublish", null), 403);
    await Expect(admin.PostAsync(manage + "/unpublish", null), 200);
    await Expect(resumedOwner.PostAsJsonAsync(attempts, sample), 400);
    await Expect(resumedOwner.GetAsync(path + "/content"), 200);
    await Expect(admin.PostAsJsonAsync(adminRoot + "/import", new { stableId = "sample" }), 200);
    await Expect(admin.PostAsync(manage + "/publish", null), 409);
    await Expect(admin.PostAsync(manage + "/approve", null), 200);
    await Expect(admin.PostAsync(manage + "/publish", null), 200);
    await Expect(resumedOwner.PostAsJsonAsync(attempts, sample), 201);
    Console.WriteLine("PASS server roles, grade privacy, placement recommendation and publication lifecycle");
    await Expect(resumedOther.GetAsync(resultPath), 403);
    await Expect(Reflect(resumedOther, id), 403);
    resumedGuest.DefaultRequestHeaders.Authorization = new("Bearer", session);
    await Expect(resumedGuest.GetAsync(path), 200);
    resumedOwner.DefaultRequestHeaders.Authorization = new("Bearer", "invalid");
    var logout = await Expect(resumedOwner.PostAsync(auth + "/logout", null), 204);
    resumedOwner.DefaultRequestHeaders.Authorization = null;
    Check(logout.Headers.GetValues("Set-Cookie").Single().StartsWith("bw_session=;"), "cookie cleared");
    await Expect(resumedOwner.GetAsync(path), 401);
    await Expect(resumedGuest.GetAsync(path), 401);
    await Expect(resumedOther.GetAsync(path), 403);
    resumedGuest.DefaultRequestHeaders.Authorization = new("Bearer", second);
    await Expect(resumedGuest.PostAsync(auth + "/logout", null), 204);
    await Expect(resumedOther.GetAsync(path), 401);
    Console.WriteLine("PASS API HTTP two-member placement, 401/403/404/409, result and reflection privacy, deterministic scoring, SQLite restart, submit and logout replay");
}
catch (Exception error)
{
    Console.Error.WriteLine(error);
    Environment.ExitCode = 1;
}
finally
{
    try { await StopServer(); }
    finally
    {
        File.Delete(sink);
        foreach (var suffix in new[] { "", "-wal", "-shm", "-journal" }) File.Delete(database + suffix);
    }
}

static void CheckFields(JsonElement value, params string[] fields) =>
    Check(value.EnumerateObject().Select(property => property.Name).Order().SequenceEqual(fields.Order()), "unexpected response fields");

static void Check(bool valid, string message)
{
    if (!valid) throw new Exception(message);
}

static async Task<HttpResponseMessage> Expect(Task<HttpResponseMessage> request, int expected)
{
    var response = await request;
    Check((int)response.StatusCode == expected, $"{response.RequestMessage!.Method} {response.RequestMessage.RequestUri!.AbsolutePath} expected {expected}, got {(int)response.StatusCode}");
    if (expected is 401 or 403 or 404)
    {
        var problem = JsonSerializer.Deserialize<JsonElement>(await response.Content.ReadAsStringAsync());
        Check(problem.TryGetProperty("status", out var status) && status.GetInt32() == expected
            && new[] { "title", "type", "code", "detail", "traceId" }.All(key =>
                problem.TryGetProperty(key, out var value) && !string.IsNullOrEmpty(value.GetString())),
            $"missing problem details for {expected}");
    }
    return response;
}

static async Task<string> Field(HttpResponseMessage response, string name) =>
    (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty(name).GetString()!;
