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

    var session = await Login(owner, "one@example.invalid");
    var second = await Login(other, "two@example.invalid");
    guest.DefaultRequestHeaders.Authorization = new("Bearer", second);
    async Task<string> Form(HttpClient client) => await Field(await Expect(client.PostAsJsonAsync(placements, placement), 200), "formId");
    var first = await Form(owner);
    Check(first == await Form(guest) && first != await Form(owner), "independent placement exposure");
    var sample = new { contentStableId = "sample", contentVersion = 1, kind = "DailyDiff" };
    var created = await Expect(owner.PostAsJsonAsync(attempts, sample), 201);
    var id = await Field(created, "id");
    var path = $"{attempts}/{id}";
    var resultPath = path + "/result";
    await Expect(owner.GetAsync(resultPath), 409);
    var draft = new { findings = new[]
    {
        new { file = "a.ts", fromLine = 1, toLine = 1, category = "bug", explanation = "sample" },
        new { file = "unrelated.ts", fromLine = 7, toLine = 7, category = "other", explanation = "extra" }
    } };
    var submit = new { idempotencyKey = "test" };
    Task<HttpResponseMessage> Reflect(HttpClient client, string attemptId) =>
        client.PostAsJsonAsync(root + "/reflections", new { attemptId, missedCategory = "bug", why = "sample", nextAction = "check" });
    var missing = Guid.NewGuid().ToString();
    await Expect(owner.GetAsync($"{attempts}/{missing}"), 404);
    await Expect(owner.GetAsync($"{attempts}/{missing}/result"), 404);
    await Expect(Reflect(owner, missing), 404);
    await Expect(guest.GetAsync(path), 403);
    await Expect(other.PutAsJsonAsync(path + "/draft", draft), 403);
    await Expect(other.PostAsJsonAsync(path + "/submit", submit), 403);
    await Expect(Reflect(other, id), 403);
    owner.DefaultRequestHeaders.Authorization = new("Bearer", "invalid");
    await Expect(owner.GetAsync(path), 401);
    owner.DefaultRequestHeaders.Authorization = null;
    await Expect(owner.GetAsync(path), 200);
    await Expect(owner.PutAsJsonAsync(path + "/draft", draft), 200);
    async Task<string> Submit(HttpClient client) =>
        await (await Expect(client.PostAsJsonAsync(path + "/submit", submit), 200)).Content.ReadAsStringAsync();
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
    await Expect(other.GetAsync(resultPath), 403);
    await Expect(other.PostAsJsonAsync(path + "/submit", submit), 403);
    var receipt = await (await Expect(Reflect(owner, id), 200)).Content.ReadFromJsonAsync<JsonElement>();
    CheckFields(receipt, "attemptId", "savedAt");
    Check(receipt.GetProperty("attemptId").GetString() == id, "reflection receipt");
    await Expect(Reflect(other, id), 403);
    var otherId = await Field(await Expect(other.PostAsJsonAsync(attempts, sample), 201), "id");
    var otherPath = $"{attempts}/{otherId}";
    await Expect(other.PostAsJsonAsync(otherPath + "/submit", submit), 200);
    var otherResult = await Expect(other.GetAsync(otherPath + "/result"), 200);
    var emptyScore = await otherResult.Content.ReadFromJsonAsync<JsonElement>();
    Check(emptyScore.GetProperty("caught").GetInt32() == 0 && emptyScore.GetProperty("missed").GetInt32() == 2
        && emptyScore.GetProperty("falseAlarms").GetInt32() == 0, "same key, independent empty submission");
    await Expect(owner.GetAsync(otherPath + "/result"), 403);
    await Expect(Reflect(owner, otherId), 403);
    guest.DefaultRequestHeaders.Authorization = new("Bearer", session);
    await Expect(guest.GetAsync(path), 200);
    await StopServer();
    Check(File.Exists(database), "SQLite database missing");
    address = await StartServer();
    using var resumedOwner = Client(ownerCookies);
    using var resumedOther = Client(otherCookies);
    using var resumedGuest = Client();
    await Expect(resumedGuest.GetAsync(resultPath), 401);
    Check(await Result(resumedOwner) == scored && await Submit(resumedOwner) == submitted, "restart result and submit replay");
    Check(await Form(resumedOther) != first, "restart placement exposure");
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
