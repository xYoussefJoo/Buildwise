# Buildwise Founding Cohort Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Everything the founding cohort needs, ready on time:
- weeks 0–3 by **2027-01-03**;
- weeks 4–8 by **2027-01-31**, before Ramadan;
- plus the runbook that carries the 9-week run and the final decision.

**Architecture:**
- **Public files (`cohort/`, `daily-diffs/`, `tools/`):** briefs, rubrics, templates and starter repos.
- **Private files (`private/`, git-ignored):** answer keys, model answers, member data, the scores workbook.
- **Placement diffs:** two private GitHub repos, so nobody sees the other form.
- **Guard:** a pre-push script that blocks private material from reaching the public repo.
- **Measurement:** one generated Excel workbook computes every success measure in the spec.

**Tech Stack:**
- Markdown and GitHub (public repo `xYoussefJoo/Buildwise`, plus private repos `buildwise-p1` and `buildwise-p2`).
- Node 24 + TypeScript + Express 5 + `node:sqlite` for the diffs and the incident repo, matching `daily-diffs/001-user-search`.
- `exceljs` + `hyperformula@3` (GPL; used only for tests) for the workbook.
- Google Forms, Discord and InstaPay.

**Spec:** `docs/superpowers/specs/2026-12-07-founding-cohort-design.md`

**Owners:** each task names who does it: **[Claude]**, **[Founder]** or **[Senior]**.
- The spec says the seniors write the diffs, the incident repo and the scenarios. Because the seniors haven't been asked yet, this plan has **Claude draft them and a senior review, edit and sign off**. The sign-off is part of the task's verification.

## Global Constraints

- **Dates:**

  | Step | Dates |
  |---|---|
  | Interviews | 2026-12-08 → 12-14 |
  | Set-up | 12-15 → 2027-01-03 |
  | Week 0 | 2027-01-04 |
  | Weeks 1–4 | Mondays Jan 11, 18, 25, Feb 1 |
  | Weeks 5–8 (Ramadan, about Feb 8 – Mar 9) | Mondays Feb 8, 15, 22, Mar 1 |

- **Language:**
  - Calls, feedback and the group chat are in **Arabic**.
  - Briefs, code, diffs, rubrics, templates and the mistake taxonomy are in **English**.
- **Time per exercise:** weeks 1–4 about **3–4 hours**; weeks 5–8 about **2–3 hours**.
- **Size:** target **20**, minimum **10**, maximum **25**. With only one senior, the maximum is **15**.
- **The cohort is free.** The week-8 pre-sale counts only real InstaPay payments with a payment reference. The founding price is about $30 in EGP for 6 months of app access.
- **Consent:**
  1. reuse of anonymised work (required);
  2. being featured by name (opt-in);
  3. anonymised Claude first-pass scoring (opt-in; anyone who declines is scored by hand).
- **Audit rule:** a member who misses two weeks in a row gets one check-in message, then moves to `Audit` (can watch, isn't scored).
- **Mistake categories (fixed list, same everywhere):** `security, data, design, testing, debugging, performance, tooling, communication`
- **Rubrics:**
  - Design/data/tools/capstone: 5 items × 0–2 = **0–10**: requirements understood · choice made with a reason · trade-offs named · failure modes considered · clearly communicated.
  - Troubleshooting: root cause (0–2) · fix correct (0–2) · postmortem quality (0–2).
  - Daily Diffs: caught / missed / false alarms / minutes / explanation (0–6).
- **Bars:**
  - completion ≥ **60%** (≥ 6 of 8 weekly exercises);
  - catch rate **+15 points** and design **+3 of 10**;
  - pre-sale ≥ **25%** of finishers **and** ≥ **5** payments;
  - group activity ≥ **50%** in week 6.
- **Override rule:** another stage goes first only if its usefulness is ≥ **0.5** above Judging code on the 1–5 scale **and** it shows improvement.
- **Privacy:**
  - Nothing under `private/` and no file containing the marker `BUILDWISE-PRIVATE` is ever tracked in git.
  - Placement diffs live only in `buildwise-p1` and `buildwise-p2`.
  - Call recordings are deleted after the cohort.
- **Code tracks (founder, 2026-12-07):** **TypeScript / Node** and **C# / .NET** (ASP.NET Core minimal API, .NET 10, `Microsoft.Data.Sqlite`, xUnit). Tasks 4, 5 and 9 build every exercise in both tracks with the same planted bugs. Placement repos: `buildwise-p1-ts`, `buildwise-p2-ts`, `buildwise-p1-net`, `buildwise-p2-net`. Daily Diffs: `daily-diffs/<nnn>-<slug>-ts/` and `-dotnet/`. Superseded: "one track, chosen on 2026-12-15". If the track is TypeScript: Node ≥ 24, Express 5, `node:sqlite`, `node --test`, matching `daily-diffs/001-user-search`. Otherwise: that stack's usual web framework, its built-in or most common SQL access and test runner, the same layout (base app on `main`, AI-style PR on a branch, private `verify-bugs` test).

## Review Focus

1. **An answer key or member data reaches the public repo** through `git add -A`, a copied file or a renamed folder. Expected: the push is blocked. Pinned by Task 1's guard tests.
2. **A member sees the same placement diff in week 0 and week 8, or sees both forms.** Expected: week 8 is always the other form, and the P1/P2 split stays within one member of even. Pinned by Task 3's workbook tests and Task 4's repo-access check.
3. **Claude scores work from someone who didn't consent.** Expected: the workbook marks that member "score by hand", and the runbook checks it before any Claude call. Pinned by Task 3 test `claude_allowed` and Task 10's runbook step.
4. **Completion uses the wrong denominator** (counting members who never did week 0, or counting `Audit` members as finishers). Expected: the denominator is members who did week 0, and finishers are those with ≥ 6 submissions. Pinned by Task 3 tests.
5. **The Ramadan dip hides inside one total.** Expected: the submission rates for weeks 1–4 and 5–8 are reported separately. Pinned by Task 3 tests.

---

### Task 1: Privacy guard and repo updates [Claude], due 2026-12-08

**Files:**
- Create: `tools/check-private.sh`, `tools/hooks/pre-push`, `tools/test-check-private.sh`
- Modify: `README.md` (replace the "Validation plan (30 days)" section), `research/interview-script.md` (live-test closing ask, "Picking the angle" Stop row)
- Modify: `private/diff-001/answer-key.md` (first line becomes `<!-- BUILDWISE-PRIVATE -->`)

**Interfaces:**
- Produces: `tools/check-private.sh` exits 0 when clean; exits 1 and prints each offending path when a tracked file is under `private/` or contains `BUILDWISE-PRIVATE`. Every later private file starts with the marker.

- [ ] **Step 1: Write the failing test** `tools/test-check-private.sh`. It works in a throwaway clone under `$TMPDIR` and runs three cases:
  - a clean tree → exit 0;
  - force-adding `private/x.md` → exit 1, and the output contains `private/x.md`;
  - tracking `cohort/leak.md` containing `BUILDWISE-PRIVATE` → exit 1, and the output contains `cohort/leak.md`.
- [ ] **Step 2: Run it.** `bash tools/test-check-private.sh` should FAIL (the script doesn't exist yet).
- [ ] **Step 3: Implement `tools/check-private.sh`** using `git ls-files` and `git grep -l BUILDWISE-PRIVATE`, and `tools/hooks/pre-push`, which runs it. Activate the hook with `git config core.hooksPath tools/hooks`.
- [ ] **Step 4: Run it.** `bash tools/test-check-private.sh` → `3 passed`. Then `bash tools/check-private.sh` on the real repo → exit 0.
- [ ] **Step 5: Update the docs.**
  - `README.md`: the plan becomes "interviews → cohort set-up → 9-week cohort → decide which stage the app builds first", with the calendar dates above and a link to the spec. Add the hook set-up command.
  - `interview-script.md`: the closing ask becomes *"Can I add you to the founding cohort? It's free, starts January 4, about 3–4 hours a week."* The "Stop" row of "Picking the angle" adds "→ don't run the cohort". The A and B rows add "→ use this angle's pitch to recruit the cohort".
- [ ] **Step 6: Commit** `chore: privacy guard and cohort plan in README`, then push. The hook runs and passes.

### Task 2: Seniors, recruitment and sign-up [Claude drafts, Founder sends], due 2026-12-14

**Files:**
- Create: `cohort/messages/ask-seniors.md`, `cohort/messages/recruit.md`, `cohort/sign-up-form.md`

**Interfaces:**
- Produces: the sign-up fields that Task 3's Members sheet uses: `name, email, phone_instapay(optional), angle(A|B), years, can_build_small_web_app(Yes|No), goal(text), commit_3_4h(Yes|No), consent_reuse(Yes), consent_named(Yes|No), consent_claude(Yes|No)`.

- [ ] **Step 1: Write `ask-seniors.md`** in Arabic and English. It covers:
  - what they'd do: review drafted diffs and scenarios, score about 5 submissions a week, join 2–3 week-7 panels;
  - about 2–3 hours a week, unpaid, credited by name;
  - the dates;
  - a reply deadline of 2026-12-12.
- [ ] **Step 2: Write `recruit.md`:**
  - an Arabic post for the group or LinkedIn;
  - a short direct message;
  - one pitch line for each angle (A: grow at work; B: pass review-AI-code interviews);
  - nothing that promises a certificate.
- [ ] **Step 3: Write `sign-up-form.md`.** List every field from Interfaces with its exact question text. Include the three consent items worded as in Global Constraints, the audit rule, the dates, and the line "the cohort is free; you'll be offered early access to the app at the end".
- [ ] **Step 4: Check the form.** Every Interfaces field appears exactly once, the three consent items match Global Constraints word for word, and `consent_reuse` is required.
- [ ] **Step 5: [Founder] Send `ask-seniors.md` to 3–4 seniors. Build the Google Form from `sign-up-form.md`.**
  - **Verify:** by 2026-12-12, record each senior's answer in `private/seniors.md` (the marker goes on line 1).
  - If fewer than 2 agree, apply the maximum of 15 and the week 5 and 7 simplifications from the spec.
- [ ] **Step 6: Commit** `docs(cohort): senior ask, recruitment messages and sign-up form`.

### Task 3: Scores workbook [Claude], due 2026-12-20

**Files:**
- Create: `tools/scores-workbook/package.json` (deps `exceljs`, devDeps `hyperformula@^3`), `tools/scores-workbook/build.cjs`, `tools/scores-workbook/build.test.cjs`
- Output: `private/cohort-1-scores.xlsx` (git-ignored)

**Interfaces:**
- Consumes: the sign-up fields from Task 2 and the mistake categories from Global Constraints.
- Produces: `buildWorkbook(outPath: string, sample?: SampleData): Promise<void>`.
  - **Sheets:** `How to use`, `Members`, `Submissions`, `Placement`, `Usefulness`, `Activity`, `Mistakes`, `PreSale`, `Summary`.
  - Members are identified by `member_id` (M01…M25), and every sheet joins on it.
  - Without `sample`, the input rows are empty. With `sample`, the rows are filled for tests.

**Sheet contents (decided here):**
- **`Members`:** `member_id, name, angle, status(Active|Audit|Dropped), consent_named, consent_claude, placement_w0(P1|P2)`, plus three formulas:
  - `did_w0`: Yes if `Placement` has a week-0 score;
  - `placement_w8`: the other form;
  - `claude_allowed`: `Yes` or `No - score by hand`.
- **`Submissions`:** one row per member, `w1…w8` as `Y` or blank, plus formulas:
  - `count`;
  - `finisher`: `count ≥ 6`, and only if `did_w0`.
- **`Placement`:** `w0_caught(0–3), w8_caught, w0_design(0–10), w8_design`, plus formulas:
  - `catch_delta_pts`: `(w8-w0)/3*100`;
  - `design_delta`.
  - Both are blank unless both weeks are filled in.
- **`Usefulness`:** one row per member, with `useful_w1..w8` (1–5) and `hard_w1..w8` (1–5) kept separate.
- **`Activity`:** one row per member, with `posted_w1..w8` as Y or blank.
- **`Mistakes`:** `member_id, week, category` (dropdown from the fixed list), `what, why, next_time`.
- **`PreSale`:** `member_id, paid(Yes|No), amount_egp, payment_ref`. A payment counts only when `paid=Yes` **and** `payment_ref` is non-empty.
- **`Summary`:** every bar from Global Constraints with Result, Target and Status, plus:
  - submission rate **and** activity rate, each for weeks 1–4 and for weeks 5–8;
  - the P1/P2 balance check;
  - average usefulness per stage and the top 2 stages (`INDEX/MATCH` + `LARGE`);
  - mistake counts per category.
  - Use only Excel-2007-era functions, so no `AVERAGEIFS` (HyperFormula 3 evaluates averages wrongly) and no `XLOOKUP`.

- [ ] **Step 1: Write the failing tests** in `build.test.cjs` (`node:test`). Each test builds the workbook with this sample data, loads it into HyperFormula with `licenseKey: 'gpl-v3'`, and checks Summary values.
  - **Members:**

    | Member | Form | Weeks submitted | Caught w0 → w8 | Design w0 → w8 | Other |
    |---|---|---|---|---|---|
    | M1 | P1 | 1–8 | 1 → 3 | 4 → 8 | `consent_claude=Yes` |
    | M2 | P2 | 1–5 | 1 → (no w8) | 3 → (no w8) | `status=Audit` |
    | M3 | P1 | 1–6 | 2 → 2 | 5 → 6 | `consent_claude=No` |
    | M4 | P2 | none, no week-0 score | | | `status=Dropped` |

  - **Usefulness** (M1, M3): w1 = 3, 3 · w2 = 5, 3 · w4: M1 = 2.
  - **Activity:** in week 6, only M1 posted. No other activity.
  - **Denominator** for every rate is the members who did week 0 (M1, M2, M3).
  - **PreSale:** M1 `Yes`, ref `IP-123`; M3 `Yes` with no ref.
  - **Mistakes:** two `security`, one `data`.

  ```js
  assert.equal(v('Summary', 'completion'), 2/3);         // M1, M3 of 3 who did w0
  assert.equal(v('Summary', 'submit_rate_w1_4'), 1);      // 12/12
  assert.equal(round(v('Summary', 'submit_rate_w5_8'), 3), 0.583); // 7/12
  assert.equal(round(v('Summary', 'catch_delta_avg'), 1), 33.3);
  assert.equal(v('Summary', 'design_delta_avg'), 2.5);
  assert.equal(v('Summary', 'presale_payments'), 1);
  assert.equal(v('Summary', 'presale_share_of_finishers'), 0.5);
  assert.equal(round(v('Summary', 'activity_w6'), 3), 0.333);
  assert.equal(v('Summary', 'activity_w1_4'), 0);
  assert.equal(round(v('Summary', 'activity_w5_8'), 3), 0.083); // 1/12
  assert.equal(v('Summary', 'top_stage_1'), 'Data');
  assert.equal(v('Summary', 'top_stage_2'), 'Judging code');
  assert.equal(v('Summary', 'p1_p2_balanced'), 'OK');
  assert.equal(v('Members', 'placement_w8', 'M1'), 'P2');
  assert.equal(v('Members', 'claude_allowed', 'M3'), 'No - score by hand');
  assert.equal(v('Mistakes', 'count', 'security'), 2);
  ```

  `v(sheet, label[, rowKey])` is a test helper that finds the cell by its label in column A (Summary) or by header + `member_id`, so the tests don't depend on exact cell addresses.
- [ ] **Step 2: Run** `cd tools/scores-workbook && npm install && node --test`. Expected: FAIL (no `build.cjs`).
- [ ] **Step 3: Implement `buildWorkbook`** in `build.cjs`.
  - Arial font. Cream input cells, grey formula cells.
  - Dropdowns for every enumerated field.
  - 25 member rows.
  - `fullCalcOnLoad`.
  - A `How to use` sheet with one example row that no formula counts.
  - Run as a CLI with `node build.cjs ../../private/cohort-1-scores.xlsx`.
- [ ] **Step 4: Run** `node --test`. Expected: all pass, and no HyperFormula error cells on any sheet.
- [ ] **Step 5: Generate** `private/cohort-1-scores.xlsx`, then run `bash tools/check-private.sh`. Expected: exit 0.
- [ ] **Step 6: Commit** `feat(tools): cohort scores workbook with tested formulas`.

### Task 4: Placement diffs P1 and P2 [Claude drafts, Senior signs off], due 2026-12-27

**Files** (each its own git repo, never inside the public repo):
- Create: `private/placement/p1/` (app + PR branch `placement`, design question `QUESTION.md`)
- Create: `private/placement/p2/` (same shape)
- Create: `private/placement/{p1,p2}-answer-key.md` and `private/placement/{p1,p2}-verify-bugs.test.ts`

**Interfaces:**
- Consumes: the structure of `daily-diffs/001-user-search` (base app on `main`, AI-style PR on a branch, private `verify-bugs.test.ts`) and the answer-key format of `private/diff-001/answer-key.md`.
- Produces: two GitHub repos, `xYoussefJoo/buildwise-p1` and `xYoussefJoo/buildwise-p2`, both **private**, each with one open PR.

**Equal difficulty, decided here:**
- Each PR is 120–180 changed lines in Express 5 + `node:sqlite`.
- Each has exactly 3 bugs from the same mix: one **security**, one **data/performance**, one **testing**.
- Each has 4–5 "not bugs" distractors.
- **P1:** a "password reset" feature. Bugs: token compared with `==` and never expires (security), reset lookups without an index plus N+1 (performance), a test that only checks the 200 status.
- **P2:** an "order history with pagination" feature. Bugs: IDOR, meaning another user's orders are readable by changing `userId` (security), OFFSET pagination that skips rows when new orders arrive (data), a test that mocks the database and asserts on the mock.
- **Design question:** P1 "sketch the parts of a URL shortener and its data"; P2 "sketch the parts of a pastebin with expiring pastes and its data". Both are scored with the 0–10 rubric.

- [ ] **Step 1: Write `p1-verify-bugs.test.ts`.** One test per bug proves it exists, plus one test showing the PR's own "happy" test still passes when the feature is broken.
- [ ] **Step 2: Run it** before the PR branch exists. Expected: FAIL (the feature is missing).
- [ ] **Step 3: Build the P1 base app** (tests pass on `main`) and the PR branch (its own tests pass, as an AI's would).
- [ ] **Step 4: Run** `p1-verify-bugs.test.ts`. Expected: all pass, so every bug is proven.
- [ ] **Step 5: Repeat steps 1–4 for P2.**
- [ ] **Step 6: Write both answer keys** (marker on line 1): bugs with line numbers, full and half credit, the fix, the distractors, and the expected minutes.
- [ ] **Step 7: [Senior] Do both diffs blind and time them.**
  - **Verify:** both are rated "realistic", and the senior's times differ by ≤ 3 minutes. If the times differ more, adjust the slower one.
- [ ] **Step 8: [Founder confirms] Create the two private repos** with `gh repo create --private` and push.
  - **Verify:** `gh repo view xYoussefJoo/buildwise-p1 --json visibility` returns `PRIVATE` (same for p2).
  - Members are invited only on 2027-01-04, each to the one repo `Members.placement_w0` gives them.

### Task 5: Week 1 Daily Diffs 002 and 003 [Claude drafts, Senior signs off], due 2026-12-30

**Files:**
- Create: `daily-diffs/002-<slug>/`, `daily-diffs/003-<slug>/` (same layout as 001) and a row each in `daily-diffs/README.md`
- Create: `private/diff-002/`, `private/diff-003/` (answer key + `verify-bugs.test.ts`)

**Interfaces:**
- Consumes: the 001 layout and the answer-key format.
- Produces: two public PRs titled as normal features.

**Decided here:**
- 002 adds a **"CSV export of users" endpoint**. Bugs: CSV/formula injection, the whole table loaded into memory (performance), and missing escaping of commas and newlines (correctness).
- 003 adds **"rate-limit the login endpoint"**. Bugs: the limit is keyed on a client-supplied header (security), an in-memory map that never evicts (performance), and a test that uses fake timers wrongly so it never reaches the limit (testing).
- Each is 120–180 changed lines.

- [ ] **Step 1: Write `verify-bugs.test.ts` for 002.** One test per bug. Run it: FAIL (no PR yet).
- [ ] **Step 2: Build the base and the PR branch.** Run `npm test` (passes) and the verify file (passes).
- [ ] **Step 3: Repeat for 003.**
- [ ] **Step 4: Write both answer keys** (marker on line 1).
- [ ] **Step 5: [Senior] Sign off on realism.** Then push the branches and open both PRs with `gh pr create`.
  - **Verify:** both PR URLs are recorded in `daily-diffs/README.md`, and `check-private.sh` passes.
- [ ] **Step 6: Commit** `feat(diffs): Daily Diffs 002 and 003 for cohort week 1`.

### Task 6: Cohort handbook, templates and rubrics [Claude], due 2026-12-20

**Files:**
- Create: `cohort/README.md`, `cohort/rubrics/design.md`, `cohort/rubrics/troubleshooting.md`, `cohort/rubrics/daily-diff.md`
- Create: `cohort/templates/mistake-log.md`, `cohort/templates/decision-record.md`, `cohort/templates/postmortem.md`, `cohort/templates/brief.md`

**Interfaces:**
- Produces: `cohort/templates/brief.md`, which every weekly brief in Tasks 7–9 follows. Its sections, in order:
  - `Goal (which end ability)`
  - `Exercise`
  - `What to submit`
  - `Time budget`
  - `How it's scored`
  - `Mistake log`
  - `Due`
- Produces: the mistake-log fields `week, category, what I missed, why, what I'll do next time`.

- [ ] **Step 1: Write `cohort/README.md`:**
  - the four end abilities;
  - the 9-week calendar with dates;
  - the weekly rhythm (Mon brief · Mon–Thu submit · Thu–Fri 2 peer reviews + scoring · Sat 60-minute call, after iftar in weeks 5–8 · Sun mistake log + topic poll);
  - how to submit (a PR to your own fork for code, a Google Doc link for design work);
  - the audit rule;
  - the language rule;
  - the consent summary.
- [ ] **Step 2: Write the rubrics and templates.**
  - The rubrics give the exact items and scales from Global Constraints, with a one-line description of a 0, a 1 and a 2 for each item.
  - The mistake log uses the fixed 8 categories.
- [ ] **Step 3: Verify.** Grep that every rubric item from Global Constraints appears verbatim, that `mistake-log.md` lists exactly the 8 categories, and that `check-private.sh` exits 0.
- [ ] **Step 4: Commit** `docs(cohort): handbook, rubrics and templates`.

### Task 7: Briefs for weeks 0–3 [Claude drafts, Senior signs off], due 2027-01-03

**Files:**
- Create: `cohort/week-00-placement/brief.md`, `cohort/week-01-judging-code/brief.md`, `cohort/week-02-data/brief.md`, `cohort/week-03-choosing-tools/brief.md`
- Create: `private/cohort/week-02/model-answer.md`, `private/cohort/week-03/model-answer.md`

**Interfaces:**
- Consumes: `cohort/templates/brief.md` (Task 6), the placement repos (Task 4), and diffs 002 and 003 (Task 5).

**Decided here:**
- **Week 2 scenarios:**
  - (a) messages for a chat app;
  - (b) orders and payments for an online shop;
  - (c) a live leaderboard.
  - The schema task is a clinic appointment-booking app. The bad-schema review includes 4 planted flaws: no unique constraint on double booking, money stored as float, a comma-separated list in a column, and a missing index on the main query.
- **Week 3:** a decision record for "real-time notifications for the clinic app", plus a critique of an AI-proposed stack (microservices + Kubernetes + MongoDB for a 3-person team).

- [ ] **Step 1: Write the four briefs** from the template, with time budget "3–4 hours" and the due dates from Global Constraints.
- [ ] **Step 2: Write the week-2 and week-3 model answers** (marker on line 1). Week 2 lists the 4 planted schema flaws.
- [ ] **Step 3: [Senior] Sign off** on scenario realism and the model answers.
- [ ] **Step 4: Verify.** Each brief has all 7 template sections in order, no brief contains a model answer, and `check-private.sh` exits 0.
- [ ] **Step 5: Commit** `docs(cohort): briefs for weeks 0-3`.

### Task 8: Briefs for weeks 4–5 and 7–8 [Claude drafts, Senior signs off], due 2027-01-31

**Files:**
- Create: `cohort/week-04-system-design-1/brief.md`, `cohort/week-05-system-design-2/brief.md`, `cohort/week-07-capstone/brief.md`, `cohort/week-08-final/brief.md`
- Create: `private/cohort/week-04/model-answer.md`, `private/cohort/week-05/model-answer.md`, `cohort/messages/presale.md`, `cohort/retro-form.md`

**Interfaces:**
- Consumes: the brief template, and the clinic app from week 2 as the running example for weeks 4–5.

**Decided here:**
- **Week 4:** design v1 of the clinic app (parts, APIs, data flow).
- **Week 5:** take it to 10× users and name what fails; review 2 peers' designs. With one senior, drop the second peer review.
- **Week 7:** the capstone is the member's own choice of app, or "a ride-booking app for a small city", with a 10-minute defense (5 minutes with one senior) booked in short slots across the week.
- **Week 8:** the other placement form, the retro form, and the pre-sale.
- **The retro form** asks, for each of weeks 1–7, "how useful (1–5)" and, separately, "how hard (1–5)", plus a free-text "what should the app build first?".
- **`presale.md`** is in Arabic: the founding price (about $30 in EGP, 6 months of early access), InstaPay details, and "reply with your payment reference".

- [ ] **Step 1: Write the four briefs.** Weeks 5–8 have time budget "2–3 hours (Ramadan)" and calls "after iftar, about 9–10 pm Cairo".
- [ ] **Step 2: Write the model answers, `retro-form.md` and `presale.md`.**
- [ ] **Step 3: [Senior] Sign off.**
- [ ] **Step 4: Verify.**
  - All briefs have the 7 template sections.
  - The weeks 5–8 briefs say 2–3 hours.
  - The retro form asks usefulness and difficulty as separate questions.
  - `check-private.sh` exits 0.
- [ ] **Step 5: Commit** `docs(cohort): briefs for weeks 4-5 and 7-8, retro and pre-sale`.

### Task 9: Week 6 incident drill [Claude drafts, Senior signs off], due 2027-01-31

**Files:**
- Create: `cohort/week-06-troubleshooting/` (brief + a runnable app with a production bug + `logs/app.log`)
- Create: `private/cohort/week-06/answer-key.md`, `private/cohort/week-06/verify-incident.test.ts`

**Interfaces:**
- Consumes: the brief template, `cohort/templates/postmortem.md`, and the troubleshooting rubric.

**Decided here:**
- **The incident:** the clinic app double-books appointments under load.
- **Root cause:** a check-then-insert race with no unique constraint.
- **Red herrings in the logs:** a slow-query warning and a retried email job.
- **The log:** about 300 lines, with timestamps that let a careful reader line up the two overlapping requests.

- [ ] **Step 1: Write `verify-incident.test.ts`.** It fires concurrent bookings for the same slot and expects 2 rows (the bug), and expects 1 row after the fix described in the answer key. Run it: FAIL (no app yet).
- [ ] **Step 2: Build the app and the log** so the test shows the bug.
- [ ] **Step 3: Apply the answer-key fix on a scratch copy.** Run the test: the "after fix" case passes. Don't commit the fix.
- [ ] **Step 4: Write the brief** (2–3 hours, Ramadan) and the answer key (marker on line 1).
- [ ] **Step 5: [Senior] Do the drill blind.** **Verify:** the root cause is findable from the logs within the time budget.
- [ ] **Step 6: Commit** `feat(cohort): week 6 incident drill`.

### Task 10: Group launch and runbook [Founder + Claude], due 2027-01-03

**Files:**
- Create: `docs/cohort-runbook.md`
- Create: `cohort/templates/decision-doc.md` (the template for `private/cohort-1-decision.md`)

**Interfaces:**
- Consumes: the Task 3 workbook, the Task 4 repos, the Tasks 5–9 content, and the Task 2 form.

**The group (decided here):** Discord, because of threads, polls and calls with screen share. Channels: `#announcements`, `#week-00` … `#week-08`, `#free-topic`, `#mistakes`, voice `live-call`.

- [ ] **Step 1: Write `docs/cohort-runbook.md`.** It has a weekly checklist for each day of the rhythm, plus:
  - **Before scoring with Claude:** check `Members.claude_allowed`. Send anonymised work only.
  - **Monday:** check the audit rule (two missed weeks → one check-in → `Audit`).
  - **After each Saturday call:** fill `Activity`, `Submissions`, `Usefulness` and `Mistakes` in the workbook.
  - **Week 0:** randomly assign P1/P2, balanced within one, and invite each member to only their repo.
  - **Week 8:** invite each member to the other repo. Run the pre-sale. Delete the call recordings after Mar 9.
  - **Final:** fill in `decision-doc.md` from the Summary sheet using the default and override rule and the missed-bar table from the spec.
- [ ] **Step 2: Write `decision-doc.md`.** Sections:
  - each bar: Result vs Target, with weeks 1–4 and 5–8 shown separately;
  - top 2 stages by usefulness, with difficulty shown alongside;
  - override check (≥ 0.5 above Judging code + improvement);
  - decision;
  - the missed-bar actions.
- [ ] **Step 3: [Founder] Create the Discord server** with the channels above, publish the sign-up form, and accept 10–25 members (or 15 with one senior).
  - **Verify:** by 2027-01-03, the Members sheet has ≥ 10 rows, all with `consent_reuse=Yes`.
- [ ] **Step 4: Dry run.** Use the runbook's week-0 steps on 2 test members, with the founder and one senior.
  - **Verify:** each test member can open only their assigned placement repo (`gh api repos/xYoussefJoo/buildwise-p2/collaborators` doesn't list a P1 member), and their scores land in the workbook.
- [ ] **Step 5: Commit** `docs: cohort runbook and decision template`.

---

## Run phase (2027-01-04 → 03-07)

No new building. Each week the Founder follows `docs/cohort-runbook.md`. The Monday brief comes from Tasks 7–9, and the Saturday call updates the workbook. After week 8, the Founder fills in `private/cohort-1-decision.md` from the Summary sheet and brings it back for the next brainstorm: what the app builds first.
