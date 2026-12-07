# Buildwise web app: roadmap

**Date:** 2026-12-07 · **Status:** approved 2026-12-07 · **Method:** `docs/roadmap/how-i-build-the-roadmap.pdf`

## Intent and why

Buildwise trains **the judgment behind the code**:
1. design a system;
2. choose the database and language, and design the data;
3. troubleshoot;
4. learn from your own mistakes.

The founding cohort (Jan 4 – Mar 7, 2027) does this by hand. The web app does it **at scale and with measurement**: realistic AI-written pull requests to review, instant scoring against a known answer key, and a **mistake map** that shows a member improving. Plenty of sites teach coding. What's hard to copy is **realistic practice + scoring + proof of improvement**, so that's what the app builds first.

This roadmap is a set of **bets in order**. Each phase ends in a **gate** with thresholds set in advance; later phases have less detail, because the cohort's data will reshape them.

## Decisions already made (founder)

| Decision | Value |
|---|---|
| Who builds | **The founder and Claude**, no hires |
| When building starts | **After the cohort decision (Gate A), mid-March 2027** |
| Stack | **ASP.NET Core (.NET 10) + Next.js**, the same pattern as LEGAN |
| Audience | **Junior and mid-level developers** (wider than the cohort's 0–3 years) |
| Code tracks | **TypeScript / Node and C# / .NET** |
| Phase 1 approach | **A: review inside the app, no member code runs on our servers** |
| Beta access | **Invite-only.** Founding members (pre-sale payers) first, their 6 months starting **Jun 7, 2027**; then the waitlist in batches of 20, **free for 4 weeks**, then the founding price |
| Content sign-off | **The seniors continue after the cohort** (asked in the same message as the cohort ask); if fewer than 2 agree, launch with **one track** |

## Goals

1. Ship one stage of the roadmap as a self-serve web app that a junior or mid-level developer can use alone, without an organizer.
2. Prove, with app data, that members **come back weekly**, **measurably improve**, and **pay**.
3. Turn the cohort's hand-made assets (exercises, answer keys, rubrics, mistake taxonomy) into a repeatable **content pipeline**.

## Non-goals (Phase 1)

- Running members' code on our servers (that's approach B; approach C comes in Phase 2).
- Teaching syntax or languages, or an in-browser IDE.
- The timer, habit tracker, to-do list or reminder emails from the first idea (only one weekly recap email, below).
- Community features inside the app: the group stays in Discord.
- Team or bootcamp accounts, a mobile app, certificates, public leaderboards.

## Anti-goals (failure even if it ships)

- A content site: pages to read instead of exercises to do.
- Scores members don't trust, because the AI grades inconsistently or the answer keys are unfair.
- Answer keys leaking (the private/public split from the cohort continues).
- Spending money before evidence: the infrastructure must stay close to zero until Gate B.

## Constraints

- **People:** the founder (product, content sign-off, users, payments) and Claude (design, code, tests, content drafts). Seniors keep signing off content realism. **[A]** The founder has about 10–15 hours a week for the app, **including reviewing Claude's work**. So the plan uses **one review point a week** (a demo plus merge), not daily reviews (my call).
- **Budget (my call; the founder didn't set one):** close to zero before revenue. One small VM (about $6–12 a month), SQLite with off-site backups, pay-as-you-go Claude API, and email on a free tier.
- **Market:** Egypt first. Prices in EGP, paid via InstaPay (manual) in Phase 1, a payment gateway in Phase 2.
- **Privacy:** the public repo holds no answer keys. The production database holds answer keys, so it is never public.

## Approaches considered (for Phase 1)

| | Approach | Trade-off | Decision |
|---|---|---|---|
| A | **Review in the app, no code execution**: click lines, categorise, explain; scored against the answer key and by AI | Cheapest and safest, the same for both tracks, fits 12 weeks; drops "prove the fix with a test" in-app | **Chosen** (founder) |
| B | Full loop: members' fixes and tests run in containers on our server | The complete experience; heavy security and hosting cost, two runtimes, puts the 12 weeks at risk | Only if data shows people won't pay without it |
| C | A + fixes checked through GitHub: hidden tests run in the member's private repo via GitHub Actions | The full loop with no code-running servers; needs a GitHub App | **Phase 2** |

## The phases

| Phase | Dates **[A]** | Goal | Ends with |
|---|---|---|---|
| **0 · Validate** | now → Mar 9, 2027 | The cohort proves people finish, improve and pay, by hand. Small app spikes only. | **Gate A**, Mar 10–14 |
| **1 · MVP** | Mar 15 → Jun 6, 2027 (12 weeks) | One stage in the app, end to end, for founding members and the waitlist | Beta, then **Gate B**, early Jul |
| **2 · Paid launch** | Jul → Sep 2027 | Public paid launch, the fix-and-test loop (C), the second stage | **Gate C**, end of Sep |
| **3 · Later** | Q4 2027 → | Teams and bootcamps, more tracks, community | — |

---

## Phase 0 · Validate (now → Mar 9, 2027)

The cohort runs as designed (`2026-12-07-founding-cohort-design.md`). The app work during it is **three time-boxed spikes** (each under one week, for Claude, with the founder reviewing). Their findings go into the Gate A decision.

| Spike | Question it answers | Done when |
|---|---|---|
| **S1 · Exercise format** | Can every Daily Diff and placement form be described as data the app can load? | A versioned **exercise spec** (YAML or JSON) describes all 12 existing exercises: the base files, the PR diff, each planted bug (file, line range, category and allowed alternatives, the 0/1/2 explanation rules), the distractors and the expected minutes. A converter reads the current repos and answer keys into it. |
| **S2 · AI scoring** | Does Claude score explanations like the seniors do, and what does it cost? | On cohort submissions **from members who opted in** (anonymised), Claude's 0–2 explanation scores agree with the human score on ≥ 80% of caught bugs, measured cost per submission, and a chosen model. |
| **S3 · Mid-level content** | What makes a diff "mid-level", and can we produce them? | 2 mid-level Daily Diffs per track (subtler bugs: authorisation across tenants, cache invalidation, a race, a retry that duplicates side effects), signed off by a senior, plus a written **difficulty guide**. |

**Gate A (Mar 10–14, 2027):** the cohort decision doc (`cohort/templates/decision-doc.md`) plus the spike results. It decides:
1. **go / change / stop** using the cohort's bars;
2. **which stage the MVP builds** (default: Judging code, the Daily Diffs);
3. **one track or both** at launch, from the sign-up split: if one track has fewer than 30% of members, launch with the other and add it in Phase 2;
4. **the founding price**, from the pre-sale.

---

## Phase 1 · MVP (Mar 15 → Jun 6, 2027)

Written for the default outcome (Judging code first). Other outcomes are under **Branches**.

### What a member can do
1. **Sign up** with email, then a magic link (no passwords). Choose a **track** and accept the AI-scoring notice.
2. Take **placement**: one form from the app's own placement pool in their track (see **Measuring improvement**). The result sets their **recommended level** (junior or mid) and their baseline.
3. Do **Daily Diffs**, about **3 a week** (the name stays even though it isn't daily):
   - read the context;
   - review the PR in a diff viewer;
   - **click a line or range** and add a finding (category from the fixed 8, plus an explanation);
   - submit.
4. **Get scored right away:**
   - each planted bug caught or missed;
   - false alarms (the answer key's distractors);
   - explanation quality 0–2 per caught bug;
   - minutes taken.
   Then the **answer reveal**: each bug, why it matters, the fix, and the test that would catch it.
5. **Log mistakes:** for each bug missed, "why" and "next time" (prefilled with the bug and its category). This feeds the **mistake map**: misses per category over time.
6. See **progress:** catch rate and explanation score over time, the mistake map, and **re-placement** on an unseen form (first after 4 weeks, then every 8 weeks), to show improvement.
7. Get a **weekly recap email**: what you did, what you missed most, and the next diff. Weekly streak: at least 2 diffs in the week.

### What the founder can do (admin)
- Import exercises from the exercise spec (S1) and publish or unpublish them per track and level.
- See members, their level, activity and scores; **mark a member as paid** (manual InstaPay with a reference, as in the cohort).
- Review **disputed scores**: a member can flag "I think this finding is right". The founder accepts it (credit plus an answer-key update) or rejects it.

### Scoring (my call)
- **Caught or missed is deterministic, and only that counts toward catch rate.** A finding catches a bug if its line range overlaps the bug's range **and** its category matches the bug's category or an allowed alternative listed in the spec. The AI never changes catch rate, which is the Gate B improvement metric.
- **Explanation 0–2 per caught bug**, scored by Claude against the bug's credit rules (0 = vague, 1 = what, 2 = what + why + fix), with the answer key in the prompt and the result cached per submission. The member sees the reasoning. This replaces the cohort's "half credit": caught + 1 is the old half credit, caught + 2 is full credit.
- **A finding on a distractor** is a false alarm. **A finding matching nothing** is "unlisted": neither credit nor penalty, and it goes to the dispute queue if the member flags it. Neither kind is scored by the AI, which also keeps cost down.
- **[A]** The model is chosen in S2; the starting candidate is **Claude Sonnet 5** (`claude-sonnet-5`) for cost.

### Measuring improvement (my call)
- **The app has its own placement pool: 3 forms per track (A, B, C)**, separate from the cohort's P1 and P2. Founding members have seen both cohort forms and their answers, so those forms can't give a valid baseline.
- The cohort's P1/P2 become **ordinary Daily Diffs** in the app.
- A member's placements always use **forms they haven't seen**, assigned at random. Re-placement comes **4 weeks** after the baseline, so beta members re-place before Gate B, and then every 8 weeks. A fourth placement waits until the pool grows (new forms are added in Phase 2).
- **No cohort data is imported into accounts.** Cohort members agreed to anonymised reuse as content, not to having their records loaded into a personal account. Founding members start fresh with an app baseline.

### Level (my call)
- Level is a **recommendation, not a gate.** The "next diff" picks from the recommended level first; members can switch level at any time.
- **Mid** = placement catch rate ≥ 2 of 3 **and** design score ≥ 6 of 10. Otherwise **junior**. This is recalculated at each re-placement.
- A member who runs out of their level's diffs is offered the other level, so mid-level members never hit an empty queue.

### Content at launch (my call)
- **Per track: 16 diffs** (10 junior, 6 mid) **plus 3 app placement forms**. **38 exercises in total** across both tracks.
- Sources:
  - the cohort's 002 and 003;
  - the S3 mid-level diffs;
  - new diffs: Claude drafts each one with proof tests that confirm its planted bugs, and a senior signs off.
- **After launch: 2 new diffs per track per week.**
- **This is Phase 1's biggest risk** (see Risks). The content pipeline starts on day 1, alongside the code.

### Beta access (founder)
- **Invite-only:** sign-up needs an invite link. The admin creates invites in batches.
- **Founding members:** access from Jun 7, 2027 for 6 months, as sold in the pre-sale. Fill `[access starts]` in `cohort/messages/presale.md` with **Jun 7, 2027**.
- **Waitlist:** 4 free weeks from their first sign-in, then the founding price (manual InstaPay). After the trial without payment, the account stays readable (history, mistake map), but new diffs are locked.
- So Phase 1 needs: invites, a trial end date, a paid-until date, and a lock on new diffs. **No paywall or free tier.**

### Architecture (decided here)
- **Backend:** ASP.NET Core minimal API on .NET 10, organised like LEGAN (Domain / Application / Infrastructure / Api); EF Core with migrations; **SQLite** with nightly off-site backups. Move to PostgreSQL only if load or features need it.
- **Frontend:** Next.js (App Router), exported statically and served by the API on one origin, the LEGAN pattern. **English UI** at launch (the content is English); Arabic UI in Phase 2.
- **Auth:** email magic links, cookie session, CSRF protection, rate limiting on sign-in.
- **Content storage:** exercise specs are loaded into the database. **Answer keys never reach the browser before the member submits.**
- **AI:** server-side Claude calls only. Prompts and answer keys stay on the server. Explanations are sent **without names or emails**.
- **Hosting:** one VM behind Nginx (as LEGAN), HTTPS, daily backups, and a simple uptime check.
- **Analytics:** our own events table (sign-up, placement done, diff submitted, recap opened, paid), so there's no third-party tracking.

### Milestones (12 weeks)

| Weeks | Ship |
|---|---|
| 1–2 | Repo, CI, deploy pipeline to the VM; auth (magic link); exercise spec import (from S1); admin publish |
| 3–5 | Diff viewer + findings; deterministic scoring; answer reveal; **content: 8 diffs per track** |
| 6–7 | AI explanation scoring (from S2), with caching and cost logging; disputes; mistake log + mistake map |
| 8–9 | Placement + level; progress page; re-placement; **content: 16 per track** |
| 10 | Weekly recap email + weekly streak; invites, trial end, paid-until and the new-diff lock; founding-member onboarding |
| 11 | Security review, load test (100 concurrent members), backups and restore drill, privacy check (no answer keys in public bundles) |
| 12 | **Beta opens** to founding members (the pre-sale payers), then the waitlist in batches of 20 |

### Gate B (after 4 beta weeks, early Jul 2027) **[A thresholds, to confirm at Gate A]**

| Question | Measure | Bar |
|---|---|---|
| Do they start? | Sign-ups who finish placement and 1 diff within 48 h | ≥ 60% |
| Do they come back? | Week-1 actives still active in week 4 | ≥ 40% |
| Do they improve? | Catch rate at the 4-week re-placement vs baseline, on unseen forms | +15 points |
| Do they trust the score? | Disputes accepted / findings scored | ≤ 3% |
| Will they pay? | Paying members (founding + new) | ≥ 40 |
| Does it cost what we think? | AI + hosting cost per active member per month | ≤ 10% of the price |

**If a bar is missed:**

| Missed | Then |
|---|---|
| Start | Fix onboarding (shorter placement, a guided first diff) before more content |
| Come back | Test cadence and recap changes for 4 weeks before Phase 2 |
| Improve | Revisit content difficulty and the answer reveal; no paid launch yet |
| Trust | Fix scoring and keys; pause new content |
| Pay | Price test on a landing page; consider the team angle (Phase 3) earlier |
| Cost | Cheaper model or batch scoring; cap diffs during the 4-week trial |

---

## Phase 2 · Paid launch (Jul → Sep 2027): goals and candidates

**Goal:** public paid launch, with a reason to pay and a reason to stay.

Candidate features, ranked at Gate B by evidence, metric moved, effort and risk removed:
- **Fix-and-test loop (approach C):** members push a fix to their private repo; a Buildwise GitHub App runs the hidden tests in GitHub Actions and reports back.
- **Second stage:** the next stage by cohort usefulness (likely data or system design). It needs **rubric scoring with AI** (0–10 design rubric) instead of the bug matching.
- **Payment gateway** (e.g. Paymob) and subscriptions in EGP, plus a USD price for the region.
- **Arabic UI** (right-to-left), English content.
- **A shareable, verified score** (if job seekers dominate) or **interview-style rounds**.
- **More content:** 2 diffs per track per week, plus a third track only if sign-ups ask for it (Python or Java).

**Gate C (end of Sep 2027):** paying members and month-3 retention, thresholds set at Gate B.

## Phase 3 · Later (Q4 2027 →): directions only

- **Teams and bootcamps:** seats, a manager view of team gaps, cohort-as-a-service for companies (the employed-junior angle).
- **Community:** in-app peer review and discussion, once the Discord group shows steady use.
- **Senior-level content and more tracks.**

---

## Branches decided in advance (applied at Gate A)

| If the cohort shows… | Then Phase 1… |
|---|---|
| Judging code is the most useful stage (default) | As written above |
| Another stage wins by ≥ 0.5 **and** shows improvement | That stage's exercises first: the same app shell, but rubric scoring with AI replaces bug matching (S2 then also tests rubric scoring), and Daily Diffs move to Phase 2 |
| Job seekers dominate | Phase 2 brings the shareable score and interview rounds forward |
| Employed juniors and managers dominate | Phase 2 adds a small team pilot (5–10 seats, manual billing) |
| One track has < 30% of members | Launch with the bigger track; add the other in Phase 2 |
| People finish and improve but don't pay | No Phase 1 build: price test on a landing page and a second cohort with a paid entry |
| People don't finish | Shorten the exercises and run cohort 2 before any build |

## Risks

| Risk | Effect | Mitigation |
|---|---|---|
| **Content takes longer to make than code** | Not enough diffs, so members run out | The pipeline starts on day 1 (S1 + S3 first); 16 per track + 3 placement forms is the launch bar; Claude drafts with proof tests, seniors only sign off (about 2–3 diffs each per week). **If fewer than 2 seniors continue after the cohort: one track at launch** |
| AI scores explanations inconsistently | Members stop trusting the score | Deterministic matching decides caught/missed; AI only scores explanations; the S2 agreement bar; disputes |
| Answer keys leak | Content loses value | Keys only on the server, never in the client bundle before submit; a check on the static export (week 11) |
| Two tracks double the content | Slower launch | The Gate A rule (one track if < 30%); shared bug patterns written once, implemented twice |
| Founder time | Delays | Claude does code and drafts; the founder's time goes to sign-off, users and payments; milestones assume 10–15 hours a week |
| Manual payments don't scale | Lost sales | Fine for ≤ 100 members; a gateway in Phase 2 |
| Eid al-Adha (about May 16–19, 2027) in weeks 9–10 | Lost days | One buffer week is built into weeks 10–12 |

## Left to the builder

- The exact exercise-spec schema (S1 settles it), the UI layout and visual design, and the email wording.
- The database schema and the project layout inside the LEGAN-style structure.
- The choice of email provider (free tier) and VM host.
- The detailed implementation plan for Phase 1, written after Gate A with superpowers:writing-plans.
