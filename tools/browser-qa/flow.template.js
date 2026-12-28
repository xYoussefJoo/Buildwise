async (page) => {
  const check = (ok, message) => { if (!ok) throw new Error(message); };
  const body = () => page.locator("body").innerText();
  await page.goto("@@BASE@@/sign-in");
  await page.locator("#magic-token").fill("@@OWNER_TOKEN@@");
  await page.getByRole("button", { name: "Sign in with token" }).click();
  await page.waitForURL((url) => /\/(app|onboarding)(?:\/|$)/.test(url.pathname));

  await page.goto("@@BASE@@/onboarding");
  await page.locator("#track-ts").check();
  await page.locator("#pref-level").selectOption("junior");
  await page.locator("#pref-goal").fill("Review discount policy changes.");
  await page.getByRole("button", { name: /Save Preferences/ }).click();
  await page.getByText(/status is now "active"/).waitFor();

  await page.goto("@@BASE@@/placement");
  await page.locator("#pl-confirm").check();
  await page.getByRole("button", { name: "Start Unseen Placement" }).click();
  await page.waitForURL("**/placement/**");
  await page.waitForFunction(() => {
    const save = [...document.querySelectorAll("button")].find((button) => button.textContent?.trim() === "Save Draft");
    return Boolean(save && !save.disabled);
  });
  const designBox = page.locator("#pl-design");
  const placementResponse = "Read current stock and update atomically. Add a concurrent request test.";
  await designBox.click();
  await designBox.pressSequentially(placementResponse);
  await page.waitForFunction((expected) => document.querySelector("#pl-design")?.value === expected, placementResponse);
  await page.getByText(`${placementResponse.length} / 4000 characters`).waitFor();
  await page.getByRole("button", { name: "Save Draft" }).click();
  await page.getByText(/Placement draft saved to SQLite/).waitFor();
  await page.reload();
  await page.waitForFunction(() => {
    const save = [...document.querySelectorAll("button")].find((button) => button.textContent?.trim() === "Save Draft");
    return Boolean(save && !save.disabled);
  });
  const recoveredPlacement = await page.locator("#pl-design").inputValue();
  const recoveredWorkspace = await page.evaluate(async () => {
    const placementId = location.pathname.split("/")[2];
    const response = await fetch(`/api/v1/placements/${placementId}`);
    return response.json();
  });
  check(recoveredPlacement.includes("atomically"), `placement draft recovery failed: ui=${recoveredPlacement}; api=${recoveredWorkspace.designResponse}`);
  await page.getByRole("button", { name: /Submit Placement/i }).click();
  await page.waitForURL("**/placement/**/result");
  await page.getByRole("heading", { name: "Placement Result" }).waitFor();
  await page.getByText("Awaiting reviewer scoring").waitFor();
  const placementResultText = await body();
  check(placementResultText.includes("Awaiting reviewer scoring"), `placement should remain pending human review: ${placementResultText}`);

  await page.goto("@@BASE@@/app");
  await page.getByRole("heading", { name: /Dashboard/i }).waitFor();
  await page.goto("@@BASE@@/app/modules/clean-code");
  await page.locator(".clean-course__lessons button").first().waitFor();
  await page.setViewportSize({ width: 1440, height: 900 });
  check((await body()).includes("Meaningful naming"), "lesson sequence missing");
  let dimensions = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
  check(dimensions.width === 1440 && dimensions.scroll <= dimensions.width, "desktop lesson overflow");
  await page.screenshot({ path: "desktop-clean-code.png", fullPage: true });
  const lessons = page.locator(".clean-course__lessons button");
  check(await lessons.count() === 10, "expected ten published Clean Code lessons");
  for (let index = 0; index < 10; index += 1) {
    await page.getByRole("button", { name: "This is a behavior risk" }).click();
    await page.getByRole("button", { name: "Complete lesson" }).click();
    if (index < 9) await page.getByText(new RegExp(`Lesson ${index + 2} of 10`)).waitFor();
  }
  await page.getByRole("button", { name: "Open final challenge" }).waitFor();
  await page.reload();
  await page.getByRole("button", { name: "Open final challenge" }).waitFor();
  check((await body()).includes("Completed"), "completed lesson progress was not restored after refresh");
  await page.getByRole("button", { name: "Open final challenge" }).click();
  await page.waitForURL("**/app/reviews/**");
  const attemptUrl = page.url();
  const attemptId = attemptUrl.split("/").pop();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator("#f-exp").fill("At the boundary the discount is omitted. Add a test expecting $90.");
  await page.getByRole("button", { name: "Add Finding" }).click();
  await page.getByRole("button", { name: "Save Draft" }).click();
  await page.waitForFunction(() => /draft saved cleanly|invalid|failed|error/i.test(document.body.innerText));
  const draftSaveState = await body();
  check(draftSaveState.includes("Draft saved cleanly"), `review draft save failed: ${draftSaveState}`);
  await page.reload();
  await page.waitForFunction(() => {
    const save = [...document.querySelectorAll("button")].find((button) => button.textContent?.trim() === "Save Draft");
    return Boolean(save && !save.disabled);
  });
  check((await body()).includes("At the boundary the discount is omitted"), "review draft recovery");
  await page.setViewportSize({ width: 390, height: 844 });
  dimensions = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
  check(dimensions.width === 390 && dimensions.scroll <= dimensions.width, "mobile review overflow");
  await page.screenshot({ path: "mobile-review.png", fullPage: true });
  const diffTab = page.getByRole("tab", { name: /Diff Viewer/i });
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
  await page.getByRole("button", { name: "Save Draft" }).click();
  await page.getByText(/Revision conflict/).waitFor();
  check((await body()).includes("Unsaved work must survive stale revision"), "stale save discarded unsaved work");
  await page.getByRole("button", { name: "Reload Latest Draft" }).click();
  await page.getByText(/Second tab change/).waitFor();
  await page.locator("#f-from").fill("4");
  await page.locator("#f-to").fill("4");
  await page.locator("#f-exp").fill("The exact $100 boundary is mishandled. Add an equality boundary test.");
  await page.getByRole("button", { name: "Add Finding" }).click();
  await page.getByRole("button", { name: "Submit Review" }).click();
  await page.waitForURL(`**/app/attempts/${attemptId}/result`);
  await page.getByRole("heading", { name: /Attempt Result & Reflection/ }).waitFor();
  await page.getByText("Pending", { exact: true }).waitFor();
  check((await body()).includes("Pending"), "final review should show pending human feedback");
  await page.locator("#ref-why").fill("I assumed the threshold was exclusive and missed the exact boundary.");
  await page.locator("#ref-next").fill("Add below, equal, and above threshold tests before reviewing discounts.");
  await page.getByRole("button", { name: "Save Reflection" }).click();
  await page.getByText("Reflection saved").waitFor();
  await page.goto("@@BASE@@/app/progress");
  await page.getByRole("heading", { name: /Progress, Baseline/ }).waitFor();
  await page.getByRole("heading", { name: /Daily Diff Attempt History \(1\)/ }).waitFor();
  const firstProgress = await body();
  check(firstProgress.toLowerCase().includes("sample size\n1"), `baseline progress must count first attempt: ${firstProgress}`);

  const otherContext = await page.context().browser().newContext({ viewport: { width: 390, height: 844 } });
  const otherPage = await otherContext.newPage();
  await otherPage.goto("@@BASE@@/sign-in");
  await otherPage.locator("#magic-token").fill("@@OTHER_TOKEN@@");
  await otherPage.getByRole("button", { name: "Sign in with token" }).click();
  await otherPage.waitForURL((url) => /\/(app|onboarding)(?:\/|$)/.test(url.pathname));
  if (new URL(otherPage.url()).pathname === "/onboarding") {
    await otherPage.locator("#track-ts").check();
    await otherPage.locator("#pref-level").selectOption("junior");
    await otherPage.locator("#pref-goal").fill("Practice privately and review progress.");
    await otherPage.getByRole("button", { name: /Save Preferences/ }).click();
    await otherPage.getByText(/status is now "active"/).waitFor();
  }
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
  const retryId = page.url().split("/").pop();
  await page.waitForURL(`**/app/attempts/${retryId}/result`);
  await page.goto("@@BASE@@/app/progress");
  await page.getByRole("heading", { name: /Daily Diff Attempt History \(2\)/ }).waitFor();
  const progressText = await body();
  check(progressText.toLowerCase().includes("sample size\n1"), "retry must not change first-attempt sample size");
  check(progressText.includes("#1") && progressText.includes("#2") && progressText.includes("retry"), "retry ordinal history missing");
  check(progressText.toLowerCase().includes("reflections logged\n1"), "reflection count missing from progress");
  await page.screenshot({ path: "desktop-progress.png", fullPage: true });
  return { passed: true, firstAttempt: attemptId, retry: retryId, ownerIsolationStatus: ownerDenied };
}
