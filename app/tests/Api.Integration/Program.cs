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
start.Environment["BUILDWISE_ENABLE_TEST_LINKS"] = "true";
start.Environment["BUILDWISE_WEB_ORIGIN"] = "https://buildwise.integration.test";
start.Environment["BUILDWISE_TEST_INVITES"] = "one@example.invalid,two@example.invalid,course-learner@example.invalid,review@example.invalid,admin@example.invalid";
start.Environment["BUILDWISE_TEST_ADMINS"] = "admin@example.invalid,reserved@example.invalid";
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
    Uri address = await StartServer();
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
    var publicCatalog = await Expect(guest.GetAsync("/api/v1/catalog"), 200);
    Check(publicCatalog.Headers.CacheControl?.NoStore == true, "public catalog is safe and not cached");
    await Expect(guest.GetAsync("/api/v1/modules/clean-code"), 401);

    // Self-service account contracts: no token or invitation variables are involved.
    await Expect(guest.PostAsJsonAsync(auth + "/signup", new
    {
        email = "admin@example.invalid",
        password = "would claim a staff identity"
    }), 409);

    using var passwordAccount = Client(new CookieContainer());
    const string passwordEmail = "course-learner@example.invalid";
    const string password = "  long passphrase 42  ";
    await Expect(guest.PostAsJsonAsync(auth + "/request-link", new { email = passwordEmail }), 200);
    var pendingToken = File.ReadAllText(sink);
    Check(pendingToken.Length > 0, "link pending before signup");
    File.WriteAllText(sink, "");
    var signupResponse = await passwordAccount.PostAsJsonAsync(auth + "/signup", new
    {
        email = passwordEmail,
        password,
        role = "admin"
    });
    Check((int)signupResponse.StatusCode == 201, $"signup expected 201, got {(int)signupResponse.StatusCode}");
    Check((await signupResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("role").GetString() == "member", "signup member profile");
    var signupCookie = signupResponse.Headers.GetValues("Set-Cookie").Single();
    Check(signupCookie.StartsWith("bw_session=") && signupCookie.Contains("httponly", StringComparison.OrdinalIgnoreCase)
        && signupCookie.Contains("samesite=strict", StringComparison.OrdinalIgnoreCase)
        && signupCookie.Contains("path=/api/v1", StringComparison.OrdinalIgnoreCase), "signup cookie flags and scope");
    Check(signupResponse.Headers.CacheControl?.NoStore == true, "signup response must not be cached");
    var firstPasswordSession = signupCookie.Split(';')[0]["bw_session=".Length..];
    var profile = await Json(passwordAccount.GetAsync(root + "/me"));
    Check(profile.GetProperty("role").GetString() == "member"
        && profile.GetProperty("status").GetString() == "active" && profile.GetProperty("consents").GetArrayLength() == 0,
        "learner active without consent");
    var challenge = await Field(await Expect(passwordAccount.PostAsJsonAsync(attempts,
        new { contentStableId = "sample", contentVersion = 1, kind = "DailyDiff" }), 201), "id");
    await Expect(passwordAccount.GetAsync($"{attempts}/{challenge}/content"), 200);
    await Expect(passwordAccount.PutAsJsonAsync(root + "/modules/clean-code/lessons/clean-code-01/completion",
        new { version = 1, completed = true }), 200);
    await Expect(passwordAccount.PatchAsJsonAsync(root + "/me/preferences", new { track = "ts" }), 200);
    var shortPassword = await Expect(guest.PostAsJsonAsync(auth + "/signup", new { email = "short@example.invalid", password = "short" }), 400);
    Check(shortPassword.Headers.CacheControl?.NoStore == true, "invalid signup response must not be cached");

    using var crossSite = Client();
    crossSite.DefaultRequestHeaders.Add("Origin", "https://attacker.example");
    var blockedOrigin = await Expect(crossSite.PostAsJsonAsync(auth + "/signup", new { email = "forged@example.invalid", password }), 403);
    Check((await blockedOrigin.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString() == "cross_site_request",
        "cross-site cookie mutation rejected");

    await Expect(passwordAccount.PostAsJsonAsync(auth + "/signup", new { email = "  COURSE-learner@example.invalid ", password }), 409);
    var genericFailure = await Expect(passwordAccount.PostAsJsonAsync(auth + "/login", new { email = passwordEmail, password = "incorrect password" }), 401);
    Check(genericFailure.Headers.CacheControl?.NoStore == true, "invalid login response must not be cached");
    var genericFailureBody = await genericFailure.Content.ReadFromJsonAsync<JsonElement>();
    Check(genericFailureBody.GetProperty("code").GetString() == "invalid_credentials", "login failure has generic code");
    await Expect(passwordAccount.PostAsJsonAsync(auth + "/login", new { email = passwordEmail, password = password.Trim() }), 401);
    await Expect(passwordAccount.PostAsJsonAsync(auth + "/login", new { email = passwordEmail, password = new string('x', 129) }), 401);
    var loggedIn = await Expect(passwordAccount.PostAsJsonAsync(auth + "/login", new { email = passwordEmail, password }), 200);
    Check((await loggedIn.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("role").GetString() == "member", "login member profile");
    var secondPasswordSession = loggedIn.Headers.GetValues("Set-Cookie").Single().Split(';')[0]["bw_session=".Length..];
    Check(firstPasswordSession != secondPasswordSession, "authentication must rotate the session");
    using var oldPasswordSession = Client();
    oldPasswordSession.DefaultRequestHeaders.Authorization = new("Bearer", firstPasswordSession);
    await Expect(oldPasswordSession.GetAsync(root + "/me"), 401);
    var logoutPassword = await Expect(passwordAccount.PostAsync(auth + "/logout", null), 204);
    Check(logoutPassword.Headers.GetValues("Set-Cookie").Single().StartsWith("bw_session=;"), "password logout clears cookie");
    await Expect(passwordAccount.GetAsync(root + "/me"), 401);
    await Expect(guest.PostAsJsonAsync(auth + "/signup", new { email = "admin@example.invalid", password }), 409);

    using var fallbackIdentifierAccount = Client(new CookieContainer());
    await Expect(fallbackIdentifierAccount.PostAsJsonAsync(auth + "/signup", new
    {
        email = "invalid@example.invalid",
        password
    }), 201);
    var malformedLogin = await Expect(fallbackIdentifierAccount.PostAsJsonAsync(auth + "/login", new
    {
        email = "not an email",
        password
    }), 401);
    Check((await malformedLogin.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString() == "invalid_credentials",
        "malformed login email cannot normalize to a valid user's identifier");

    using var racingSignupA = Client(new CookieContainer());
    using var racingSignupB = Client(new CookieContainer());
    var duplicateRace = await Task.WhenAll(
        racingSignupA.PostAsJsonAsync(auth + "/signup", new { email = "racing@example.invalid", password }),
        racingSignupB.PostAsJsonAsync(auth + "/signup", new { email = "racing@example.invalid", password }));
    Check(duplicateRace.Count(response => response.StatusCode == HttpStatusCode.Created) == 1
        && duplicateRace.Count(response => response.StatusCode == HttpStatusCode.Conflict) == 1,
        "concurrent duplicate signup creates exactly one identity");

    await Expect(fallbackIdentifierAccount.GetAsync($"{attempts}/{challenge}/content"), 403);
    await Expect(guest.PostAsJsonAsync(auth + "/consume-link", new { token = pendingToken }), 400);
    await Expect(guest.PostAsJsonAsync(auth + "/request-link", new { email = passwordEmail }), 200);
    Check(File.ReadAllText(sink).Length == 0, "password account link suppressed");
    await Expect(guest.PostAsJsonAsync(auth + "/signup", new { email = "RESERVED@example.invalid", password }), 409);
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
        var cookie = result.Headers.GetValues("Set-Cookie").Single();
        var lowerCookie = cookie.ToLowerInvariant();
        Check(lowerCookie.StartsWith("bw_session=") && lowerCookie.Contains("httponly")
            && lowerCookie.Contains("samesite=strict") && lowerCookie.Contains("path=/api/v1"), "cookie flags");
        var responseBody = await result.Content.ReadFromJsonAsync<JsonElement>();
        Check(!responseBody.TryGetProperty("sessionId", out _) && !responseBody.TryGetProperty("memberId", out _)
            && !responseBody.TryGetProperty("email", out _), "test-link response must not expose session credentials");
        await Expect(client.PostAsJsonAsync(auth + "/consume-link", new { token }), 400);
        return cookie.Split(';')[0]["bw_session=".Length..];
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
    Check((await Json(other.GetAsync(root + "/me"))).GetProperty("track").ValueKind == JsonValueKind.Null, "foreign profile");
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
    var catalog = await Json(owner.GetAsync(root + "/catalog"));
    Check(catalog.GetProperty("items").GetArrayLength() == 1, "single catalog pillar");
    var codeReview = catalog.GetProperty("items")[0];
    Check(codeReview.GetProperty("slug").GetString() == "code-review" &&
        codeReview.GetProperty("topics").EnumerateArray().Select(x => x.GetString()).SequenceEqual(["testing", "clean-code"]),
        "Code Review catalog metadata");
    var catalogModules = codeReview.GetProperty("modules").EnumerateArray().ToArray();
    Check(catalogModules.Select(x => x.GetProperty("slug").GetString()).SequenceEqual(["clean-code", "how-senior-engineers-review-code"]),
        "catalog includes both modules once in stable order");
    Check(catalogModules[0].GetProperty("title").GetString() == "Clean Code: Order Discounts" &&
        catalogModules[0].GetProperty("status").GetString() == "published" &&
        catalogModules[0].GetProperty("synthetic").GetBoolean() && catalogModules[0].GetProperty("version").GetInt32() == 1,
        "catalog exposes safe Clean Code metadata and version");
    Check(catalogModules[1].GetProperty("title").GetString() == "How Senior Engineers Review Code" &&
        catalogModules[1].GetProperty("version").GetInt32() == 1, "legacy review metadata remains published");
    await Expect(owner.GetAsync(root + "/catalog"), 200);
    var legacyModule = await Json(owner.GetAsync(root + "/modules/how-senior-engineers-review-code"));
    Check(legacyModule.GetProperty("steps").GetArrayLength() == 4 &&
        legacyModule.GetProperty("steps")[0].GetProperty("title").GetString() == "Infer intent" &&
        legacyModule.GetProperty("steps")[3].GetProperty("title").GetString() == "Propose a test" &&
        legacyModule.GetProperty("practice").GetString() == "/api/v1/exercises?type=dailyDiff",
        "legacy lesson payload and local progression steps remain compatible");
    await Expect(owner.GetAsync(root + "/modules/not-published"), 404);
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
    Check(emptyModuleProgress.GetProperty("version").GetInt32() == 1 &&
        emptyModuleProgress.GetProperty("completedLessonIds").GetArrayLength() == 0, "empty lesson progress");
    await Expect(owner.PutAsJsonAsync(root + "/modules/clean-code/lessons/clean-code-01/completion", new { version = 1, completed = true }), 200);
    var repeatedCompletion = await Json(owner.PutAsJsonAsync(root + "/modules/clean-code/lessons/clean-code-01/completion", new { version = 1, completed = true }));
    Check(repeatedCompletion.GetProperty("completedLessonIds").EnumerateArray().Count() == 1,
        "repeated completion is idempotent");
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
    start.Environment["BUILDWISE_TEST_ADMINS"] += "," + passwordEmail;
    Check(File.Exists(database), "SQLite database missing");
    address = await StartServer();
    using var restartedPassword = Client(new CookieContainer());
    var persistedLogin = await Expect(restartedPassword.PostAsJsonAsync(auth + "/login", new
    {
        email = passwordEmail,
        password
    }), 200);
    Check((await persistedLogin.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("role").GetString() == "member"
        && (await Json(restartedPassword.GetAsync(root + "/me"))).GetProperty("role").GetString() == "member",
        "password credential and ordinary role survive API restart");
    var savedProfile = await Json(restartedPassword.GetAsync(root + "/me"));
    Check(savedProfile.GetProperty("track").GetString() == "ts" && savedProfile.GetProperty("consents").GetArrayLength() == 0
        && (await Json(restartedPassword.GetAsync(moduleProgressPath))).GetProperty("completedLessonIds").GetArrayLength() == 1,
        "preferences and progress persist without consent");
    Console.WriteLine("PASS learner signup, challenge isolation, link separation, rotation, restart and optional preferences");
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

    var rateLimited = false;
    using var rateClient = Client();
    for (var attempt = 0; attempt < 20; attempt++)
    {
        var response = await rateClient.PostAsJsonAsync(auth + "/login", new { email = passwordEmail, password = "wrong repeated password" });
        if (response.StatusCode != HttpStatusCode.TooManyRequests) continue;
        Check(response.Content.Headers.ContentType?.MediaType == "application/problem+json", "429 ProblemDetails");
        await Expect(rateClient.PostAsJsonAsync(auth + "/LOGIN/", new { email = passwordEmail, password }), 429);
        rateLimited = true;
        Check(response.Headers.RetryAfter is not null && response.Headers.CacheControl?.NoStore == true,
            "rate-limit response includes Retry-After and is not cached");
        break;
    }
    Check(rateLimited, "repeated password login attempts are rate limited");
    Console.WriteLine("PASS signup/login rate limit returns no-store 429 with Retry-After");

    await StopServer();
    start.Environment.Remove("BUILDWISE_ENABLE_TEST_LINKS");
    start.Environment.Remove("BUILDWISE_TEST_LINK_SINK");
    start.Environment.Remove("BUILDWISE_TEST_INVITES");
    start.Environment.Remove("BUILDWISE_TEST_ADMINS");
    start.Environment.Remove("BUILDWISE_TEST_REVIEWERS");
    var disabledDatabase = database + ".no-links";
    start.Environment["BUILDWISE_DB_PATH"] = disabledDatabase;
    address = await StartServer();
    using var noFixtureLinks = Client();
    using var malformed = new StringContent("{", System.Text.Encoding.UTF8, "application/json");
    var badJson = await Expect(noFixtureLinks.PostAsync(auth + "/login", malformed), 400);
    Check(badJson.Content.Headers.ContentType?.MediaType == "application/problem+json", "malformed JSON ProblemDetails");
    await Expect(noFixtureLinks.PostAsJsonAsync(auth + "/signup", new { email = passwordEmail, password }), 201);
    await Expect(noFixtureLinks.PostAsJsonAsync(auth + "/signup", new { email = "long@example.invalid", password = new string('x', 129) }), 400);
    foreach (var length in new[] { 12, 128 })
    {
        var boundary = new { email = $"boundary{length}@example.invalid", password = new string('x', length) };
        await Expect(noFixtureLinks.PostAsJsonAsync(auth + "/signup", boundary), 201);
        await Expect(noFixtureLinks.PostAsJsonAsync(auth + "/login", boundary), 200);
    }
    var unknown = await Expect(noFixtureLinks.PostAsJsonAsync(auth + "/login", new { email = "absent@example.invalid", password }), 401);
    var unknownBody = await unknown.Content.ReadFromJsonAsync<JsonElement>();
    foreach (var key in new[] { "code", "detail", "title" })
        Check(unknownBody.GetProperty(key).GetString() == genericFailureBody.GetProperty(key).GetString(), "generic login errors");
    var hiddenRequestLink = await noFixtureLinks.PostAsJsonAsync(auth + "/request-link", new { email = "someone@example.invalid" });
    Check((int)hiddenRequestLink.StatusCode == 404 && hiddenRequestLink.Headers.CacheControl?.NoStore == true,
        "legacy link request endpoint must be absent outside explicit isolated fixtures");
    var hiddenConsumeLink = await noFixtureLinks.PostAsJsonAsync(auth + "/consume-link", new { token = "not-a-token" });
    Check((int)hiddenConsumeLink.StatusCode == 404 && hiddenConsumeLink.Headers.CacheControl?.NoStore == true,
        "legacy link consume endpoint must be absent outside explicit isolated fixtures");
    Console.WriteLine("PASS fixture-only test-link endpoints absent without explicit temp-db test configuration");
    await StopServer();
    foreach (var suffix in new[] { "", "-wal", "-shm", "-journal" }) File.Delete(disabledDatabase + suffix);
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
