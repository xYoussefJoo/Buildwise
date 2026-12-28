async (page) => {
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const body = () => page.locator("body").innerText();
  const requireProfile = async (response, status) => {
    check(response.status() === status, "Expected " + status + " profile response, got " + response.status());
    const profile = await response.json();
    check(Array.isArray(profile?.consents), "Missing member profile");
    check(!/session.?id|password|token|member.?id/i.test(JSON.stringify(profile)), "Profile exposed private fields");
    check((await response.headerValue("cache-control"))?.includes("no-store"), "Profile response must not be cached");
    return profile;
  };
  const capture = async (name) => {
    for (const width of [1440, 1024, 801, 800, 768, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      check(overflow <= 0, name + " overflow at " + width + " by " + overflow);
      if (width === 1440 || width === 390) await page.screenshot({ path: name + "-" + width + ".png", fullPage: true });
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  };
  const browserErrors = [];
  let captureJourneyNetwork = false;
  let allowOneExpectedStaleConflictConsole = false;
  let allowExpectedAuthCheckConsole = 0;
  let allowOneExpectedDuplicateSignupConsole = false;
  let allowOneExpectedInviteDisabledConsole = false;
  const journeyResponsePromises = [];
  await page.addInitScript(() => {
    window.__bwLayoutShift = 0;
    if (typeof PerformanceObserver !== "undefined") {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.__bwLayoutShift += entry.value;
        }
      });
      observer.observe({ type: "layout-shift", buffered: true });
    }
  });
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    // Intentional negative-control probes below expect specific HTTP statuses.
    if (allowOneExpectedStaleConflictConsole && /^Failed to load resource:.*\b409 \(Conflict\)$/i.test(text)) {
      allowOneExpectedStaleConflictConsole = false;
      return;
    }
    if (allowOneExpectedDuplicateSignupConsole && /^Failed to load resource:.*\b409 \(Conflict\)$/i.test(text)) {
      allowOneExpectedDuplicateSignupConsole = false;
      return;
    }
    if (allowOneExpectedInviteDisabledConsole && /^Failed to load resource:.*\b404 \(Not Found\)$/i.test(text)) {
      allowOneExpectedInviteDisabledConsole = false;
      return;
    }
    if (allowExpectedAuthCheckConsole > 0 && /^Failed to load resource:.*\b401 \(Unauthorized\)$/i.test(text)) {
      allowExpectedAuthCheckConsole -= 1;
      return;
    }
    browserErrors.push(text);
  });
  page.on("response", (response) => {
    if (!captureJourneyNetwork) return;
    journeyResponsePromises.push((async () => {
      const headers = await response.allHeaders();
      let responseBodyBytes = null;
      try {
        responseBodyBytes = (await response.body()).byteLength;
      } catch {
        // Some browser-managed responses do not expose a body; use Content-Length if present.
      }
      const contentLengthBytes = Number(headers["content-length"]);
      return {
        path: new URL(response.url()).pathname,
        resourceType: response.request().resourceType(),
        status: response.status(),
        responseBytes: responseBodyBytes ?? (Number.isFinite(contentLengthBytes) ? contentLengthBytes : 0),
        byteSource: responseBodyBytes === null ? "content-length" : "response-body",
        timing: response.request().timing(),
      };
    })());
  });
  const email = `qa-${"@@RUN_ID@@"}-owner@example.test`;
  const password = `Bwqa-${Math.random().toString(36).slice(2)}-Buildwise!`;
  const ownerContext = page.context();
  const guestContext = await page.context().browser().newContext();
  const guestCoursePage = await guestContext.newPage();
  await guestCoursePage.goto("@@BASE@@/app/modules/clean-code");
  await guestCoursePage.waitForURL(/\/sign-in/);
  const guestReturnTo = new URL(guestCoursePage.url()).searchParams.get("returnTo");
  check(guestReturnTo?.startsWith("/app/modules/clean-code"), "guest course access must return to its safe internal destination after sign-in");
  check(!(await guestCoursePage.locator("body").innerText()).includes("Meaningful naming"), "guest saw protected course content");
  await guestContext.close();
  const measureWebRoute = async (routePath, heading) => {
    const sample = async () => {
      const started = Date.now();
      const response = await page.goto(`@@BASE@@${routePath}`);
      await page.getByRole("heading", { name: heading }).waitFor();
      return {
        status: response?.status() ?? 0,
        elapsedMs: Date.now() - started,
        responseBytes: response ? (await response.body()).byteLength : 0,
      };
    };
    const cold = await sample();
    const warm = [];
    for (let index = 0; index < 5; index += 1) warm.push(await sample());
    const sorted = warm.map((item) => item.elapsedMs).sort((a, b) => a - b);
    return { path: routePath, cold, warmSamples: warm, medianWarmMs: sorted[2] };
  };
  const webRouteMeasurements = [];
  allowExpectedAuthCheckConsole = 20;
  webRouteMeasurements.push(await measureWebRoute("/", /sign in/i));
  webRouteMeasurements.push(await measureWebRoute("/sign-in", /sign in/i));
  webRouteMeasurements.push(await measureWebRoute("/sign-up", /create account/i));
  await page.goto("@@BASE@@/");
  await page.getByRole("heading", { name: /sign in/i }).waitFor();
  await page.screenshot({ path: "sign-in.png", fullPage: true });
  await page.getByRole("link", { name: /create account/i }).click();
  await page.waitForURL("**/sign-up");
  await page.getByRole("heading", { name: /create account/i }).waitFor();
  await page.getByLabel(/email/i).waitFor();
  allowExpectedAuthCheckConsole = 0;
  await capture("signup");
  const signupEmailField = page.getByLabel(/email/i);
  const signupPasswordField = page.getByLabel(/password/i);
  check((await signupEmailField.getAttribute("autocomplete")) === "email", "signup email autocomplete is missing");
  check((await signupPasswordField.getAttribute("autocomplete")) === "new-password", "signup password manager autocomplete is missing");
  await signupEmailField.fill(email);
  await signupPasswordField.fill(password);
  await page.getByRole("button", { name: "Show password" }).click();
  check((await signupPasswordField.getAttribute("type")) === "text", "show password control did not reveal the password");
  await page.getByRole("button", { name: "Hide password" }).click();
  check((await signupPasswordField.getAttribute("type")) === "password", "hide password control did not conceal the password");
  const signupResponsePromise = page.waitForResponse((response) =>
    new URL(response.url()).pathname === "/api/v1/auth/signup" && response.request().method() === "POST");
  const journeyStartedAt = Date.now();
  captureJourneyNetwork = true;
  await page.getByRole("button", { name: /create account|sign up/i }).click();
  const signupResponse = await signupResponsePromise;
  const signupBody = await requireProfile(signupResponse, 201);
  await page.waitForURL("**/app/roadmap");
  const signupToCoursesMs = Date.now() - journeyStartedAt;
  const meAfterSignup = await page.evaluate(async () => {
    const response = await fetch("/api/v1/me", { cache: "no-store", credentials: "same-origin" });
    return { status: response.status, body: await response.json() };
  });
  check(meAfterSignup.status === 200, "profile lookup after signup failed");
  check(JSON.stringify(signupBody) === JSON.stringify(meAfterSignup.body), "signup profile differs from /me");
  const cookie = (await ownerContext.cookies()).find((item) => item.name === "bw_session");
  check(Boolean(cookie?.httpOnly) && cookie?.path === "/api/v1" && cookie?.sameSite === "Strict", "session cookie flags are unsafe");
  const browserCredentialKeys = await page.evaluate(() =>
    Object.keys(localStorage).filter((key) => /session|token|password/i.test(key)));
  check(browserCredentialKeys.length === 0, "authentication material was written to localStorage");
  await page.goto("@@BASE@@/");
  await page.waitForURL("**/app/roadmap");
  await page.getByRole("heading", { name: /choose a course|courses/i }).waitFor();
  captureJourneyNetwork = false;
  webRouteMeasurements.push(await measureWebRoute("/app/roadmap", /choose a course|courses/i));
  captureJourneyNetwork = true;
  allowOneExpectedDuplicateSignupConsole = true;
  const duplicateSignup = await page.evaluate(async ({ emailAddress, secret }) => {
    const response = await fetch("/api/v1/auth/signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: emailAddress, password: secret }),
    });
    return { status: response.status, body: await response.json() };
  }, { emailAddress: email, secret: password });
  allowOneExpectedDuplicateSignupConsole = false;
  check(duplicateSignup.status === 409, `duplicate signup should be rejected (${duplicateSignup.status})`);
  check(duplicateSignup.body.code === "account_unavailable", "duplicate signup should use the non-enumerating response");
  const failedLoginContext = await page.context().browser().newContext();
  const failedLoginPage = await failedLoginContext.newPage();
  await failedLoginPage.goto("@@BASE@@/sign-in");
  await failedLoginPage.getByLabel(/email/i).fill(email);
  await failedLoginPage.getByLabel(/password/i).fill(`${password}-wrong`);
  await failedLoginPage.getByRole("button", { name: /^sign in$/i }).click();
  await failedLoginPage.getByText(/email or password.*incorrect|could not sign in|sign-in failed/i).waitFor();
  const failedLoginText = await failedLoginPage.locator("body").innerText();
  check(!/account.*not found|email.*does not exist|unknown email/i.test(failedLoginText), "login error disclosed account existence");
  await failedLoginContext.close();
  allowOneExpectedInviteDisabledConsole = true;
  const inviteEndpoint = await page.evaluate(async () => {
    const response = await fetch("/api/v1/auth/request-link", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "not-a-test-invite@example.test" }),
    });
    return response.status;
  });
  allowOneExpectedInviteDisabledConsole = false;
  check(inviteEndpoint === 404, `legacy invite endpoint should be disabled, got ${inviteEndpoint}`);
  const layoutShiftBeforeJourney = await page.evaluate(() => window.__bwLayoutShift ?? 0);
  await page.getByRole("heading", { name: /choose a course|courses/i }).waitFor();
  await page.getByText("How Senior Engineers Review Code", { exact: true }).waitFor();
  await page.getByText(/Clean Code/i).first().waitFor();
  check(!/complete onboarding|required placement|record consent/i.test(await body()), "new learner was forced through a wizard or consent prompt");
  await capture("explore");
  const search = page.getByRole("searchbox", { name: "Search courses" });
  await search.fill("Clean Code");
  await page.getByText("How Senior Engineers Review Code", { exact: true }).waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: /Clean Code/i }).first().waitFor();
  await search.fill("");
  await page.getByText("How Senior Engineers Review Code", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Dark mode" }).click();
  await page.getByRole("link", { name: "Home", exact: true }).click();
  await page.getByRole("heading", { name: "Welcome back!" }).waitFor();
  await page.locator('html[data-theme="dark"]').waitFor();
  await capture("home-dark");
  await page.getByRole("button", { name: "Dark mode" }).click();
  await page.locator('html[data-theme="light"]').waitFor();
  await capture("home");
  await page.getByRole("link", { name: "Explore", exact: true }).click();
  await page.getByText("How Senior Engineers Review Code", { exact: true }).waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  const mobileCoursesDim = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
  check(
    mobileCoursesDim.width === 390 && mobileCoursesDim.scroll <= mobileCoursesDim.width,
    `mobile courses overflow: ${JSON.stringify(mobileCoursesDim)}`,
  );
  await page.screenshot({ path: "mobile-courses.png", fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  const cleanCodeCard = page.locator("article").filter({
    has: page.getByRole("heading", { name: /Clean Code/i }),
  });
  const cleanCodeStart = cleanCodeCard.getByRole("link", { name: /Start course|Continue|Review/ });
  const courseSelectionStartedAt = Date.now();
  await cleanCodeStart.click();
  await page.waitForURL(/\/app\/modules\/clean-code(\?|$)/);
  await page.locator(".clean-course__lessons button").first().waitFor();
  const coursesToLessonMs = Date.now() - courseSelectionStartedAt;
  captureJourneyNetwork = false;
  const journeyResponses = await Promise.all(journeyResponsePromises);
  const requestCounts = new Map();
  for (const response of journeyResponses) requestCounts.set(response.path, (requestCounts.get(response.path) ?? 0) + 1);
  const duplicateRequests = [...requestCounts.entries()].filter(([, count]) => count > 1).map(([path, count]) => ({ path, count }));
  const journeyResponseBytes = journeyResponses.reduce((total, response) => total + response.responseBytes, 0);
  const lessonLayoutShiftTotal = await page.evaluate(() => window.__bwLayoutShift ?? null);
  const lessonLayoutShift = lessonLayoutShiftTotal === null ? null : Math.max(0, lessonLayoutShiftTotal - layoutShiftBeforeJourney);
  const apiTimings = journeyResponses
    .filter((response) => response.path.startsWith("/api/v1/catalog") || response.path.startsWith("/api/v1/modules/"))
    .map((response) => ({
      path: response.path,
      status: response.status,
      responseEndMs: Number.isFinite(response.timing.responseEnd) ? response.timing.responseEnd : null,
      responseBytes: response.responseBytes,
    }));
  const coldApiTimings = ["/api/v1/catalog", "/api/v1/modules/clean-code"]
    .map((path) => apiTimings.find((response) => response.path === path)).filter(Boolean);
  const warmApiMeasurements = await page.evaluate(async () => {
    const endpoints = ["/api/v1/catalog", "/api/v1/modules/clean-code"];
    return Promise.all(endpoints.map(async (path) => {
      const samples = [];
      for (let index = 0; index < 5; index += 1) {
        const start = performance.now();
        const response = await fetch(path, { cache: "no-store", credentials: "same-origin" });
        const responseBytes = (await response.arrayBuffer()).byteLength;
        samples.push({ status: response.status, elapsedMs: Math.round((performance.now() - start) * 100) / 100, responseBytes });
      }
      const sorted = samples.map((item) => item.elapsedMs).sort((a, b) => a - b);
      return { path, sampleCount: samples.length, samples, medianWarmMs: sorted[2] };
    }));
  });
  check(warmApiMeasurements.every((item) => item.samples.every((sample) => sample.status === 200)), "warm catalog/module response failed");

  const cleanModule = await page.evaluate(async () => {
    const response = await fetch("/api/v1/modules/clean-code");
    return response.json();
  });
  check(cleanModule.lessons?.length === 10, "expected ten published Clean Code lessons");
  const firstLessonId = cleanModule.lessons[0].lessonId;
  const courseProgress = await page.evaluate(async () => {
    const response = await fetch("/api/v1/modules/clean-code/progress?version=1");
    return response.json();
  });
  check(Array.isArray(courseProgress.completedLessonIds), "new account must be able to access courses without onboarding");
  check(courseProgress.completedLessonIds.length === 0, "fresh account should start without fabricated course progress");
  check(await page.getByRole("button", { name: "Complete lesson" }).isDisabled(), "unseen check skipped");
  await page.getByRole("button", { name: "Show feedback" }).click();
  await page.getByText("Feedback:", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Complete lesson" }).click();
  await page.getByText("Lesson 2 of 10").waitFor();
  await page.screenshot({ path: "clean-code-lesson.png", fullPage: true });

  const legacyCard = page.locator("article").filter({
    has: page.getByRole("heading", { name: "How Senior Engineers Review Code" }),
  });
  const learningNav = page.getByRole("navigation", { name: "Learning navigation" });
  await learningNav.getByRole("link", { name: "Explore" }).click();
  await page.waitForURL("**/app/roadmap");
  await legacyCard.getByRole("link", { name: /Start course|Continue|Review/ }).click();
  await page.waitForURL(/\/app\/modules\/how-senior-engineers-review-code(\?|$)/);
  await page.getByRole("heading", { name: "How Senior Engineers Review Code" }).waitFor();
  await page.screenshot({ path: "legacy-course.png", fullPage: true });
  await learningNav.getByRole("link", { name: "Explore" }).click();
  await cleanCodeCard.getByRole("link", { name: /Start course|Continue|Review/ }).click();
  await page.waitForURL(/\/app\/modules\/clean-code(\?|$)/);
  const restoredProgress = await page.evaluate(async () => {
    const response = await fetch("/api/v1/modules/clean-code/progress?version=1");
    return response.json();
  });
  check(restoredProgress.completedLessonIds.length === 1 && restoredProgress.completedLessonIds[0] === firstLessonId,
    "course switching must preserve the completed lesson under its stable versioned ID");
  const directRouteStartedAt = Date.now();
  await page.goto("@@BASE@@/app/modules/clean-code");
  await page.locator(".clean-course__lessons button").first().waitFor();
  const directRouteToLessonMs = Date.now() - directRouteStartedAt;
  check(await page.locator(".clean-course__lessons button").count() === 10, "direct Clean Code deep link broke");
  await page.getByRole("button", { name: "Show feedback" }).waitFor();
  await page.setViewportSize({ width: 1440, height: 900 });
  check((await body()).includes("Meaningful naming"), "lesson sequence missing");
  let dimensions = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
  check(
    dimensions.width === 1440 && dimensions.scroll <= dimensions.width,
    `desktop lesson overflow: ${JSON.stringify(dimensions)}`,
  );
  await page.screenshot({ path: "desktop-clean-code.png", fullPage: true });
  const lessons = page.locator(".clean-course__lessons button");
  check(await lessons.count() === 10, "expected ten published Clean Code lessons");
  await page.setViewportSize({ width: 390, height: 844 });
  dimensions = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
  check(
    dimensions.width === 390 && dimensions.scroll <= dimensions.width,
    `mobile lesson overflow: ${JSON.stringify(dimensions)}`,
  );
  await page.screenshot({ path: "mobile-clean-code.png", fullPage: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();
  await page.getByText("Lesson 2 of 10").waitFor();
  for (let index = 1; index < 10; index += 1) {
    await page.getByRole("button", { name: "Show feedback" }).click();
    await page.getByRole("button", { name: "Complete lesson" }).click();
    if (index < 9) await page.getByText(new RegExp(`Lesson ${index + 2} of 10`)).waitFor();
  }
  await page.getByRole("button", { name: "Open final challenge" }).waitFor();
  await page.reload();
  await page.getByRole("button", { name: "Open final challenge" }).waitFor();
  check((await body()).includes("Completed"), "completed lesson progress was not restored after refresh");
  const originalSessionValue = cookie.value;
  await page.getByRole("button", { name: /profile/i }).click();
  allowExpectedAuthCheckConsole = 6;
  const logoutResponsePromise = page.waitForResponse((response) =>
    new URL(response.url()).pathname === "/api/v1/auth/logout" && response.request().method() === "POST");
  await page.getByRole("button", { name: /sign out/i }).click();
  const logoutResponse = await logoutResponsePromise;
  check(logoutResponse.status() === 204, `logout did not revoke the session (${logoutResponse.status()})`);
  await page.waitForURL(/\/sign-in/);
  const signedOutMe = await page.evaluate(async () => (await fetch("/api/v1/me")).status);
  check(signedOutMe === 401, `logout left a valid session (${signedOutMe})`);
  await page.goBack();
  await page.waitForURL(/\/sign-in/);
  check(!(await body()).includes("Completed"), "browser Back revealed private course content after logout");
  await page.goto("@@BASE@@/app/modules/clean-code");
  await page.waitForURL(/\/sign-in/);
  await page.getByLabel(/email/i).fill(email);
  await page.getByLabel(/password/i).fill(password);
  allowExpectedAuthCheckConsole = 0;
  const loginResponsePromise = page.waitForResponse((response) =>
    new URL(response.url()).pathname === "/api/v1/auth/login" && response.request().method() === "POST");
  await page.getByRole("button", { name: /^sign in$/i }).click();
  const loginResponse = await loginResponsePromise;
  await requireProfile(loginResponse, 200);
  await page.waitForURL(/\/app\/modules\/clean-code(\?|$)/);
  const rotatedCookie = (await ownerContext.cookies()).find((item) => item.name === "bw_session");
  check(Boolean(rotatedCookie?.httpOnly) && rotatedCookie.value !== originalSessionValue, "login did not rotate the protected session cookie");
  await page.getByRole("button", { name: "Open final challenge" }).waitFor();
  check((await body()).includes("Completed"), "progress did not resume after sign-out and sign-in");
  await page.getByRole("button", { name: "Open final challenge" }).click();
  await page.getByRole("heading", { name: "Choose learning preferences" }).waitFor();
  await page.getByLabel("Language", { exact: true }).selectOption("dotnet");
  await page.getByLabel("Experience level", { exact: true }).selectOption("mid");
  await page.getByRole("button", { name: "Save preferences and continue" }).click();
  await page.waitForURL("**/app/reviews/**");
  const savedPreferences = await page.evaluate(async () => {
    const response = await fetch("/api/v1/me");
    return response.json();
  });
  check(savedPreferences.track === "dotnet" && savedPreferences.level === "mid", "inline challenge preferences were not saved");
  check(savedPreferences.consents.length === 0 && savedPreferences.aiScoringEnabled === false, "challenge setup silently changed optional consent");
  const attemptUrl = page.url();
  const attemptId = attemptUrl.split("/").pop();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator("#f-exp").fill("At the boundary the discount is omitted. Add a test expecting $90.");
  for (const name of ["Save Draft", "Submit Review"]) {
    await page.getByRole("button", { name }).click();
    check(await page.locator("#f-builder-err").isVisible(), name + " ignored unfinished text");
    check((await page.locator("#f-exp").inputValue()).includes("discount is omitted"), "lost unfinished text");
  }
  await page.getByRole("button", { name: "Add Finding" }).click();
  await page.getByRole("button", { name: "Save Draft" }).click();
  await page.waitForFunction(() => /draft saved|invalid|failed|error/i.test(document.body.innerText));
  const draftSaveState = await body();
  check(draftSaveState.includes("Draft saved"), `review draft save failed: ${draftSaveState}`);
  await page.reload();
  await page.waitForFunction(() => {
    const save = [...document.querySelectorAll("button")].find((button) => button.textContent?.trim() === "Save Draft");
    return Boolean(save && !save.disabled);
  });
  check((await body()).includes("At the boundary the discount is omitted"), "review draft recovery");
  await page.goto("@@BASE@@/app/modules/clean-code");
  await page.getByRole("button", { name: "Open final challenge" }).click();
  await page.waitForURL(`**/app/reviews/${attemptId}`);
  await page.getByRole("button", { name: "Save Draft" }).waitFor();
  check(page.url().endsWith(`/app/reviews/${attemptId}`), "unfinished challenge draft was not resumed");
  await page.setViewportSize({ width: 390, height: 844 });
  dimensions = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
  check(dimensions.width === 390 && dimensions.scroll <= dimensions.width, "mobile review overflow");
  await capture("review");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("tab", { name: "Task" }).click();
  const diffTab = page.getByRole("tab", { name: /^(?:Code|Diff Viewer)$/i });
  await diffTab.focus();
  await page.keyboard.press("Enter");
  check(await diffTab.getAttribute("aria-selected") === "true", "keyboard pane selection");

  const secondTab = await page.context().newPage();
  await secondTab.goto(attemptUrl);
  await secondTab.waitForFunction(() => {
    const save = [...document.querySelectorAll("button")].find((button) => button.textContent?.trim() === "Save Draft");
    return Boolean(save && !save.disabled);
  });
  await secondTab.locator("#f-from").fill("2");
  await secondTab.locator("#f-to").fill("2");
  await secondTab.locator("#f-exp").fill("Second tab change at current revision.");
  await secondTab.getByRole("button", { name: "Add Finding" }).click();
  const secondSaveResponse = secondTab.waitForResponse((response) => response.url().includes("/draft") && response.request().method() === "PUT");
  await secondTab.getByRole("button", { name: "Save Draft" }).click();
  const secondSave = await secondSaveResponse;
  const secondSaveBody = await secondSave.text();
  check(secondSave.ok(), `second-tab save failed (${secondSave.status()}): ${secondSaveBody}`);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator("#f-from").fill("3");
  await page.locator("#f-to").fill("3");
  await page.locator("#f-exp").fill("Unsaved work must survive stale revision.");
  await page.getByRole("button", { name: "Add Finding" }).click();
  const staleConflictResponse = page.waitForResponse(
    (response) => response.url().includes("/draft") && response.request().method() === "PUT" && response.status() === 409,
  );
  allowOneExpectedStaleConflictConsole = true;
  await page.getByRole("button", { name: "Save Draft" }).click();
  const staleConflict = await staleConflictResponse;
  check(staleConflict.status() === 409, `expected stale draft conflict, got ${staleConflict.status()}`);
  await page.getByText(/This draft changed in another tab/).waitFor();
  allowOneExpectedStaleConflictConsole = false;
  check((await body()).includes("Unsaved work must survive stale revision"), "stale save discarded unsaved work");
  await page.getByRole("button", { name: "Reload Latest Draft" }).click();
  await page.getByText(/Second tab change/).waitFor();
  check((await body()).includes("Unsaved work must survive stale revision"), "reload erased the local conflict copy");
  await page.getByRole("button", { name: "Restore finding" }).click();
  await page.getByRole("button", { name: "Save Draft" }).click();
  await page.getByText("Draft saved.", { exact: true }).waitFor();
  await page.reload();
  await page.getByText(/Second tab change/).waitFor();
  check((await body()).includes("Unsaved work must survive stale revision"), "recovered finding missing from saved revision");
  await page.locator("#f-from").fill("4");
  await page.locator("#f-to").fill("4");
  await page.locator("#f-exp").fill("The exact $100 boundary is mishandled. Add an equality boundary test.");
  await page.getByRole("button", { name: "Add Finding" }).click();
  const submissionPromise = page.waitForResponse((response) =>
    new URL(response.url()).pathname === `/api/v1/attempts/${attemptId}/submit` && response.request().method() === "POST");
  await page.getByRole("button", { name: "Submit Review" }).click();
  await page.getByRole("button", { name: "Confirm submit" }).click();
  const submissionResponse = await submissionPromise;
  check(submissionResponse.status() === 200, `review submission failed (${submissionResponse.status()})`);
  const submittedResult = await submissionResponse.json();
  const submissionBody = submissionResponse.request().postDataJSON();
  const replayResponse = await page.evaluate(async ({ id, body }) => {
    const response = await fetch(`/api/v1/attempts/${id}/submit`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return { status: response.status, body: await response.json() };
  }, { id: attemptId, body: submissionBody });
  check(replayResponse.status === 200, `idempotent submission replay failed (${replayResponse.status})`);
  check(JSON.stringify(replayResponse.body) === JSON.stringify(submittedResult), "idempotent submission replay changed its result");
  await page.waitForURL(`**/app/attempts/${attemptId}/result`);
  await page.getByRole("heading", { name: /Review feedback/ }).waitFor();
  await page.getByText("Pending", { exact: true }).waitFor();
  check((await body()).includes("Pending"), "final review should show pending human feedback");
  await capture("feedback");
  await page.locator("#ref-why").fill("I assumed the threshold was exclusive and missed the exact boundary.");
  await page.locator("#ref-next").fill("Add below, equal, and above threshold tests before reviewing discounts.");
  await page.getByRole("button", { name: "Save Reflection" }).click();
  await page.getByText("Reflection saved").waitFor();
  await page.goto("@@BASE@@/app/progress");
  await page.getByRole("heading", { name: /Your progress/ }).waitFor();
  await page.getByRole("heading", { name: /Daily Diff Attempt History \(1\)/ }).waitFor();
  await capture("progress");
  const firstProgress = await body();
  check(firstProgress.toLowerCase().includes("sample size\n1"), `baseline progress must count first attempt: ${firstProgress}`);

  const otherContext = await page.context().browser().newContext({ viewport: { width: 390, height: 844 } });
  const otherPage = await otherContext.newPage();
  const secondEmail = `qa-${"@@RUN_ID@@"}-other@example.test`;
  const secondPassword = `Bwqa-${Math.random().toString(36).slice(2)}-Buildwise!`;
  await otherPage.goto("@@BASE@@/sign-up");
  await otherPage.getByLabel(/email/i).fill(secondEmail);
  await otherPage.getByLabel(/password/i).fill(secondPassword);
  const secondSignupResponsePromise = otherPage.waitForResponse((response) =>
    new URL(response.url()).pathname === "/api/v1/auth/signup" && response.request().method() === "POST");
  await otherPage.getByRole("button", { name: /create account|sign up/i }).click();
  const secondSignupResponse = await secondSignupResponsePromise;
  await requireProfile(secondSignupResponse, 201);
  await otherPage.waitForURL("**/app/roadmap");
  const mobileOtherDim = await otherPage.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
  check(
    mobileOtherDim.width === 390 && mobileOtherDim.scroll <= mobileOtherDim.width,
    `mobile second-learner courses overflow: ${JSON.stringify(mobileOtherDim)}`,
  );
  const secondLegacyCard = otherPage.locator("article").filter({
    has: otherPage.getByRole("heading", { name: "How Senior Engineers Review Code" }),
  });
  await secondLegacyCard.getByRole("link", { name: /Start course|Continue|Review/ }).click();
  await otherPage.waitForURL("**/app/modules/how-senior-engineers-review-code");
  await otherPage.getByRole("heading", { name: "How Senior Engineers Review Code" }).waitFor();
  const ownerDenied = await otherPage.evaluate(async (id) => {
    const response = await fetch(`/api/v1/attempts/${id}`);
    return response.status;
  }, attemptId);
  check(ownerDenied === 403, `other member must not read owner attempt; got ${ownerDenied}`);
  await otherContext.close();
  await page.goto("@@BASE@@/app/modules/clean-code");
  await page.getByRole("button", { name: "Open final challenge" }).click();
  await page.waitForURL("**/app/reviews/**");
  await page.getByRole("button", { name: "Submit Review" }).click();
  await page.getByRole("button", { name: "Confirm submit" }).click();
  const retryId = page.url().split("/").pop();
  await page.waitForURL(`**/app/attempts/${retryId}/result`);
  await page.goto("@@BASE@@/app/progress");
  await page.getByRole("heading", { name: /Daily Diff Attempt History \(2\)/ }).waitFor();
  const progressText = await body();
  check(progressText.toLowerCase().includes("sample size\n1"), "retry must not change first-attempt sample size");
  check(progressText.includes("#1") && progressText.includes("#2") && progressText.includes("retry"), "retry ordinal history missing");
  check(progressText.toLowerCase().includes("reflections logged\n1"), "reflection count missing from progress");

  const tabTo = async (locator, label) => {
    let focused = false;
    for (let index = 0; index < 24; index += 1) {
      await page.keyboard.press("Tab");
      focused = await locator.evaluate((element) => element === document.activeElement);
      if (focused) break;
    }
    check(focused, `keyboard could not reach ${label}`);
    const focusVisible = await locator.evaluate((element) => {
      const style = getComputedStyle(element);
      return style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) > 0;
    });
    check(focusVisible, `${label} has no visible keyboard focus indicator`);
  };
  await page.goto("@@BASE@@/app/roadmap");
  await page.getByRole("heading", { name: /choose a course|courses/i }).waitFor();
  const keyboardCleanCodeCard = page.locator("article").filter({
    has: page.getByRole("heading", { name: /Clean Code/i }),
  });
  const keyboardCleanCodeLink = keyboardCleanCodeCard.getByRole("link", { name: /Start course|Continue|Review/ });
  await tabTo(keyboardCleanCodeLink, "Clean Code course link");
  await page.keyboard.press("Enter");
  await page.waitForURL(/\/app\/modules\/clean-code(\?|$)/);
  await page.locator(".clean-course__lessons button").first().waitFor();
  await page.screenshot({ path: "desktop-courses-and-progress.png", fullPage: true });
  check(browserErrors.length === 0, `browser console/page errors: ${browserErrors.join(" | ")}`);
  return {
    passed: true,
    firstAttempt: attemptId,
    retry: retryId,
    ownerIsolationStatus: ownerDenied,
    signupToCoursesMs,
    coursesToLessonMs,
    directRouteToLessonMs,
    journeyResponseCount: journeyResponses.length,
    journeyResponseBytes,
    duplicateRequests,
    lessonLayoutShift,
    apiTimings,
    coldApiTimings,
    warmApiMeasurements,
    webRouteMeasurements,
    browserErrors,
  };
}
