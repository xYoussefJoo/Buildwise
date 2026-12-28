// node tools/browser-qa/staff.mjs <isolated root containing Release API and production Next build>
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile, access } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

assert(process.argv[2], "Supply an isolated build root");
const root = resolve(process.argv[2]);
const web = join(root, "app/src/Web");
const api = join(root, "app/src/Api/bin/Release/net10.0/Buildwise.Api.dll");
await access(api);
await access(join(web, ".next/BUILD_ID"));
const require = createRequire(import.meta.url);
const paths = [root, web, process.cwd()];
if (process.env.APPDATA) paths.push(join(process.env.APPDATA, "npm/node_modules/@playwright/cli"));
const { chromium } = require(require.resolve("playwright", { paths }));
const host = "127.0.0.1";
async function port() {
  const server = createServer();
  await new Promise((ok, fail) => server.once("error", fail).listen(0, host, ok));
  const value = server.address().port;
  await new Promise(ok => server.close(ok));
  return value;
}
const webPort = await port();
const apiPort = await port();
assert.notEqual(webPort, apiPort);
const origin = "http://" + host + ":" + webPort;
const upstream = "http://" + host + ":" + apiPort;
const run = await mkdtemp(join(tmpdir(), "bw-staff-"));
const sink = join(run, "link");
const emails = ["member", "reviewer", "admin"].map(role => role + "@example.invalid");
const children = [];
const pageErrors = [];
let browser;
async function start(cmd, args, cwd, env, url) {
  const child = spawn(cmd, args, { cwd, windowsHide: true, stdio: "ignore", env: { ...process.env, ...env } });
  children.push(child);
  for (let i = 0; i < 100; ++i) {
    assert.equal(child.exitCode, null, cmd + " exited before startup");
    const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(2500) }).catch(() => null);
    if (res?.ok) return;
    await delay(200);
  }
  throw Error(cmd + " readiness timeout");
}
async function request(page, path, data, status = 200, method = data ? "POST" : "GET") {
  const response = await page.request.fetch(origin + "/api/v1" + path,
    { method, data, headers: { origin }, maxRedirects: 0 });
  assert.equal(response.status(), status, method + " " + path + " returned " + response.status());
  return response;
}
async function login(role, email) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", error => pageErrors.push(role + ": " + error.name));
  page.on("console", message => {
    if (message.type() === "error") pageErrors.push(role + ": console error");
  });
  page.setDefaultTimeout(10000);
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await request(page, "/auth/request-link", { email });
  const token = (await readFile(sink, "utf8")).trim();
  await writeFile(sink, "");
  assert(token, "Missing synthetic link");
  const profile = await (await request(page, "/auth/consume-link", { token })).json();
  assert.equal(profile.role, role);
  return page;
}
async function clickPost(page, button, endpoint) {
  const [response] = await Promise.all([
    page.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/v1" + endpoint),
    button.click()
  ]);
  assert.equal(response.status(), 200, endpoint);
}
try {
  await start("dotnet", [api, "--urls", upstream], root, {
    BUILDWISE_TEST_INVITES: emails.join(","), BUILDWISE_TEST_REVIEWERS: emails[1],
    BUILDWISE_TEST_ADMINS: emails[2], BUILDWISE_ENABLE_TEST_LINKS: "true",
    BUILDWISE_TEST_LINK_SINK: sink, BUILDWISE_DB_PATH: join(run, "staff.sqlite"),
    BUILDWISE_WEB_ORIGIN: origin
  }, upstream + "/health");
  await access(join(run, "staff.sqlite"));
  await start(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", host, "-p", String(webPort)],
    web, { BUILDWISE_API_ORIGIN: upstream, NEXT_TELEMETRY_DISABLED: "1" }, origin + "/sign-in");
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const member = await login("member", emails[0]);
  const reviewer = await login("reviewer", emails[1]);
  const admin = await login("admin", emails[2]);
  const sample = { contentStableId: "sample", contentVersion: 1, kind: "DailyDiff" };
  const { id } = await (await request(member, "/attempts", sample, 201)).json();
  const path = "/attempts/" + id;
  const { revision } = await (await request(member, path + "/draft", {
    revision: 0, findings: [{ file: "a.ts", fromLine: 1, toLine: 1, category: "bug", explanation: "Check boundary." }]
  }, 200, "PUT")).json();
  await request(member, path + "/submit", { revision, idempotencyKey: "staff-test" });
  const pending = await (await request(member, path + "/result")).json();
  assert.equal(pending.status, "review_pending");
  const score = "/admin/reviews/" + id + "/score";
  const grade = { score: 2, feedback: "You identified the boundary.", reason: "Internal rubric note" };
  await member.goto(origin + "/admin");
  await member.getByRole("heading", { name: "Staff access required" }).waitFor();
  await request(member, "/admin/reviews", undefined, 403);
  await request(member, score, grade, 403);
  await request(reviewer, "/admin/content", undefined, 403);
  await request(reviewer, "/admin/content/sample/unpublish", {}, 403);
  console.log("PASS learner and reviewer permission boundaries");
  await reviewer.goto(origin + "/admin");
  await reviewer.getByRole("heading", { name: "Review queue (1)" }).waitFor();
  assert.equal(await reviewer.locator("#content-gov-head").count(), 0);
  await reviewer.locator("#rev-feedback").fill(grade.feedback);
  await reviewer.locator("#rev-reason").fill(grade.reason);
  const submit = reviewer.getByRole("button", { name: "Submit Final Score" });
  const input = reviewer.locator("#rev-score");
  await input.fill("");
  let invalidSent = false;
  const block = async route => {
    invalidSent = true;
    console.error("FAIL blank score submitted as", route.request().postDataJSON().score);
    await route.fulfill({ status: 400, json: { code: "invalid_score" } });
  };
  await reviewer.route("**/score", block);
  await submit.click();
  await reviewer.locator("#rev-score-err").waitFor();
  await reviewer.unroute("**/score", block);
  await input.fill("2");
  await clickPost(reviewer, submit, score);
  await reviewer.getByText(/Recorded score 2\/2/).waitFor();
  const result = await (await request(member, path + "/result")).json();
  assert.equal(result.status, "scored");
  assert.equal(result.feedback, grade.feedback);
  assert(!("reason" in result || "reviewerId" in result || JSON.stringify(result).includes(grade.reason)));
  await member.goto(origin + "/app" + path + "/result");
  await member.getByText(grade.feedback, { exact: true }).waitFor();
  assert.equal(await member.getByText(grade.reason).count(), 0);
  console.log("PASS reviewer grading and learner feedback privacy");
  await admin.goto(origin + "/admin");
  const row = admin.getByRole("row").filter({ has: admin.getByRole("cell", { name: "sample", exact: true }) });
  const act = name => clickPost(admin, row.getByRole("button", { name, exact: true }),
    name === "Stage Draft" ? "/admin/import" : "/admin/content/sample/" + name.toLowerCase());
  await act("Unpublish");
  await request(member, "/attempts", sample, 400);
  await request(member, path + "/content");
  await act("Stage Draft");
  await row.getByText("draft", { exact: true }).waitFor();
  assert(await row.getByRole("button", { name: "Publish", exact: true }).isDisabled());
  await request(admin, "/admin/content/sample/publish", {}, 409);
  await act("Approve");
  await act("Publish");
  await request(member, "/attempts", sample, 201);
  console.log("PASS unpublish, existing attempt access, import, approval gate and republish");
  assert(!invalidSent, "Blank score must be rejected by the form");
  assert.deepEqual(pageErrors, []);
  console.log("PASS staff browser acceptance");
} finally {
  await browser?.close();
  for (const child of children.reverse()) {
    if (child.exitCode !== null || !child.pid) continue;
    const done = new Promise(ok => child.once("exit", ok));
    child.kill();
    await done;
  }
  await rm(run, { recursive: true, force: true, maxRetries: 3 });
}
