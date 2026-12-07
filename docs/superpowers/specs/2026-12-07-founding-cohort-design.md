# Buildwise founding cohort: design

**Date:** 2026-12-07 · **Status:** approved 2026-12-07

## Intent and why

Buildwise does not teach how to write code; plenty of sites do that, and AI now writes most of it. Buildwise teaches **the judgment behind the code: what code should exist**. Companies are moving their hiring in the same direction (see `research/2026-12-05-desk-research.md`, section 3).

At the end of the Buildwise roadmap, a developer can (the founder's words):
1. design the system for an app;
2. choose its database and language, and design its data;
3. troubleshoot when things break;
4. learn from their own mistakes.

Before building an app, we run the **whole roadmap by hand** as one 8-week **founding cohort**. It tests four things before any product code exists:
- whether the roadmap works;
- whether people finish it;
- whether they measurably improve;
- whether they pay.

Its results decide **which stage the app builds first** (approach B, below).

## Goals

1. Run one cohort through every roadmap stage: a placement week (week 0), then 8 weeks (weeks 1–8), so 9 calendar weeks.
2. Measure completion, improvement (start vs end), which stages members value most, and willingness to pay.
3. Leave behind reusable assets (exercises, answer keys, rubrics, a mistake taxonomy). These become the app's first content.
4. Start the community as a simple group whose members choose its discussion topics.

## Non-goals

- No app, website or platform code. The tools are a group chat, GitHub, forms and video calls.
- No teaching of syntax or programming languages. Members can already code.
- No certificate or credential yet.
- No community features built into a product. The group is just a group.

## Anti-goals (failure even if it "runs")

- It turns into a reading course or a list of links. Every week must be **practice + feedback**, not content.
- Members watch and lurk instead of submitting work.
- The organizer burns out. The weekly workload must fit the time budget below.
- The group goes quiet after week 2.

## Constraints

- **People:** the founder (organizer) plus 2–3 senior engineers from the founder's network who write exercises and give feedback.
  - **The seniors have not been asked yet** (founder). Asking them is the first set-up step: about 2–3 hours a week each, unpaid, credited by name.
  - **Fallback if only one agrees:** cap the cohort at 15, the organizer writes more of the content, and weeks 5 and 7 are simplified (week 5 drops the second peer review; week 7 defenses shrink to 5 minutes).
- **Time:**
  - **[A]** The organizer has about 8 hours a week while the cohort runs.
  - **[A]** Members are working developers or job seekers with 3–4 hours a week.
- **Money:** free tools only.
- **Privacy:** the GitHub repo `xYoussefJoo/Buildwise` is **public**, so answer keys, rubrics' model answers and member data live only in the git-ignored `private/` folder, never in the repo.
- **Audience:** junior developers (0–3 years) who can already build a small web app. Mostly from Egypt and the region at first, so prices are regional.
- **Language (founder):**
  - Calls, feedback and the group chat are in **Arabic**.
  - Briefs, code, diffs, rubrics and the mistake taxonomy are in **English**, so the content can be reused in the app.
- **Programming language (founder, 2026-12-07, from public Egypt data: JS/TS lead languages; ASP.NET and Express lead backend frameworks):**
  - **Two tracks: TypeScript / Node and C# / .NET (ASP.NET Core on .NET 10 LTS).** Members choose at sign-up.
  - Every code exercise (placement P1/P2, the week-1 Daily Diffs, the week-6 incident) exists in both tracks with the **same planted bugs**, so scores compare across tracks.
  - Design, data and tools weeks are shared.
  - This roughly doubles the code-exercise work for the seniors' sign-off.
  - Design, data and troubleshooting exercises are language-agnostic.

## Approaches considered

| | Approach | Trade-off | Decision |
|---|---|---|---|
| A | **Content first:** publish the full roadmap as a website (stages, topics, resources) | Fast and complete-looking, but it is the copyable part (roadmap.sh does it free) and has no practice or score to charge for | Rejected |
| B | **Practice first in the app, one stage at a time** (placement + Stage 1 Daily Diffs first) | Builds the real differentiator; early users get one stage only | **Next**, after the cohort |
| C | **Hand-run cohort first:** the whole roadmap as an 8-week program in a group, scored by people | Tests the full roadmap and willingness to pay before code; costs the organizer weekly time and doesn't scale | **Chosen** (founder's pick) |

## The roadmap (what the cohort covers)

| Week | Stage | Exercise (practice, not reading) | Output from each member |
|---|---|---|---|
| 0 | **Placement** | An unseen placement Daily Diff + one small design question ("sketch the parts of a URL shortener and its data") | Baseline scores |
| 1 | **Judging code** | 2 Daily Diffs (review, explain, fix, test) | Findings + fixes |
| 2 | **Data** | Choose a database for 3 short scenarios and give reasons; design the tables and indexes for one app; review a bad schema | Choices + schema |
| 3 | **Choosing tools** | Write a one-page decision record, "why I chose X", for a scenario; critique an AI-proposed tech stack | Decision record + critique |
| 4 | **System design I** | Design v1 of an app: parts, APIs, data flow | Diagram + one page |
| 5 | **System design II** | Take week 4's design to 10× users: caching, queues, what fails and how; review 2 peers' designs | Revised design + 2 reviews |
| 6 | **Troubleshooting** | Incident drill: a broken repo plus logs; find the root cause, fix it, write a postmortem | Fix + postmortem |
| 7 | **Capstone** | Design one real app end to end and defend every choice in a live review | Design doc + 10-min defense |
| 8 | **Final check** | A *parallel* placement (different Daily Diff and design question of equal difficulty), retro, and the pre-sale | Final scores + feedback |

**Learning from mistakes runs through every week, not as a stage.**
- After each exercise, every member logs: what I missed, why, and what I'll do next time.
- Each entry is tagged with a category (security, data, design, testing, debugging, communication…).
- Over 8 weeks this builds each member's **mistake map**. It is also the first version of the app's mistake taxonomy.

**Placement integrity (my call):**
- Daily Diff 001 is public and used in interviews, so it is **not** a placement test.
- Seniors write two unseen placement diffs of equal difficulty: one for week 0 and one for week 8, assigned at random half-and-half so difficulty differences cancel out.
- They live in a private repo until used.
- Placement only sets a baseline. It is not an entry gate; the entry check is a yes to "can you build a small web app?" on the sign-up form.

## Weekly rhythm

| Day | What happens |
|---|---|
| Mon | Organizer posts the week's brief and exercise in the group |
| Mon–Thu | Members work and submit (a PR to their own fork, or a doc) |
| Thu–Fri | Each member reviews 2 peers' submissions; seniors and the organizer score |
| Sat | 60-minute live call: walk through the answer, the common mistakes, and the best submissions. Recorded for anyone who misses it. |
| Sun | Members add their mistake-log entry; poll for the group's free topic for next week |

**Community (founder's decision): just a group, and members choose its topics.** Alongside the exercise thread, each week has an open discussion on a topic the group votes for.

## Scoring and feedback

- **Daily Diffs:** caught / missed / false alarms / minutes / explanation (0–6), as in `private/diff-001/answer-key.md`.
- **Design, data, tools and capstone work:** one rubric, each item 0–2:
  - requirements understood;
  - choice made with a reason;
  - trade-offs named;
  - failure modes considered;
  - clearly communicated.
- **Troubleshooting:** root cause found (0–2), fix correct (0–2), postmortem quality (0–2).
- **Who scores:**
  - Peers give comments but no score.
  - The organizer or a senior gives the score.
  - **[A]** Claude may draft a first-pass score; a person always sets the final one.

## Measuring success

| Question | Measure | Bar **[A]** |
|---|---|---|
| Do people finish? | Members submitting at least 6 of the 8 weekly exercises (weeks 1–8) | ≥ 60% |
| Do they improve? | Week 8 vs week 0 on the parallel placement | Daily Diff catch rate +15 points; design rubric +3 of 10 |
| Which stages matter? | Weekly "how useful was this week?" (1–5) and a final ranking | Top 2 stages chosen to build first in the app |
| Will they pay? | Week-8 pre-sale: **real payments** for early access to the app (not "would you pay?") | ≥ 25% of finishers pay; ≥ 5 payments |
| Does the group live? | Members posting in the group per week | ≥ 50% in week 6 |

## Size (my call)

- **Target 20 members, minimum 10, maximum 25.**
- Below 10, the improvement and completion numbers mean little.
- Above 25, scoring and the week-7 defenses (10 minutes each) no longer fit the organizer's time. The defenses run as 2–3 panel sessions with the seniors.
- Recruiting: interviewees, then the founder's network, then public posts.

## Price (founder's decision)

**The cohort is free. At week 8 we pre-sell early access to the app.**
- **Free is a weaker test of paying,** because a free signup proves less than a paid one. So the week-8 pre-sale must collect **real money**: a founding price for early access to the app, paid via InstaPay. A "yes, I'd pay" doesn't count (my call).
- **Free cohorts lose more members** (my call). To counter this, sign-up is an application: a short form with "what do you want to get out of this?" and a commitment to 3–4 hours a week. Members who miss two weeks in a row get one check-in message, then move to "audit" status (they can watch but are not scored).
- **[A]** Founding price: about $30 equivalent in EGP for 6 months of app access, final price set before week 8.

## Calendar (founder's decision: early January, through Ramadan)

| Dates (2027) | Week | Note |
|---|---|---|
| Dec 8–14 (2026) | Interviews | Recruit and ask the seniors |
| Dec 15 – Jan 3 | Set-up | Group, sign-up form, placement diffs, weeks 0–3 content |
| Jan 4 | 0: Placement | |
| Jan 11 → Feb 1 | 1–4 | Judging code, Data, Choosing tools, System design I |
| Feb 8 → Mar 1 | 5–8 | **During Ramadan (about Feb 8 – Mar 9)** |

**Ramadan adjustments (my call):**
- Weeks 5–8 exercises are sized for about 2–3 hours, not 3–4.
- The live call moves to after iftar (about 9–10 pm Cairo time).
- Week-7 defenses are booked in short slots across the week instead of one long session.
- In the decision doc, completion and activity are reported **separately for weeks 1–4 and weeks 5–8**, so a Ramadan dip isn't mistaken for a weak roadmap.
- Content for weeks 5–8 is finished before Feb 8, so nothing has to be written during Ramadan.

## Consent (my call)

The sign-up form asks for agreement to:
1. reuse anonymised submissions and mistake logs as Buildwise content (required);
2. be featured by name as a "best submission" (opt-in);
3. have work sent to Claude, anonymised, for a first-pass score (opt-in; anyone who declines is scored by hand).

Call recordings stay inside the group and are deleted after the cohort.

## The decision the results drive (my call)

At the end, a one-page decision doc (`private/cohort-1-decision.md`) picks what the app builds first:
- **Default:** placement + Daily Diffs (approach B), because it is the easiest to deliver by app.
- **Override:** a different stage goes first only if it ranks clearly higher on usefulness (≥ 0.5 points on the 1–5 scale) **and** shows real improvement. Usefulness is asked separately from "how hard was this week?".
- **If the bars are missed:**

| Missed bar | Then |
|---|---|
| Completion | Shorten the weeks and run cohort 2 |
| Improvement | Fix the exercises before building anything |
| Paying | Test approach B's price on a landing page before building anything |

## Where things live

- **Public repo:** exercise briefs, Daily Diffs, starter repos (`daily-diffs/`, plus a new `cohort/` folder per week).
- **`private/` (git-ignored):** answer keys, model answers, rubric scores, member list, mistake logs, payment records.
- **The group:** announcements, the weekly thread, peer reviews and free topics.

## Relation to the existing validation plan

**Update (founder, 2026-12-07): the interviews are dropped.** Desk research and public data already cover the pain and the stack, and the cohort itself measures finishing, improvement and paying. Recruiting is done directly with `cohort/messages/recruit.md` and the sign-up form. **The stop rule is now: fewer than 10 sign-ups by 2027-01-03 → don't start.** The original text below is kept for the record.

The week-1 interviews (`research/interview-script.md`) still run first (my call):
- The cohort goes ahead unless the interviews hit the script's **"Stop"** outcome.
- The winning angle (A: employed junior, or B: job seeker) shapes the cohort's pitch and who is recruited first. The roadmap stays the same.

Their purpose also shifts in two ways:
- The final ask changes from "join the 10-day Daily Diff test" to **"join the founding cohort"**.
- The interviews become the cohort's recruiting channel.

The README's 30-day plan is replaced by: interviews → cohort set-up → 8-week cohort → decide which stage to build first in the app.

## Left to the builder

- The exact content of each exercise beyond what the roadmap table says. Seniors write the Daily Diffs, the incident repo and the scenarios.
- The group's channel layout, the forms, the call times, and the rubric wording.
- How submissions are collected (forks, PRs or docs), as long as answers stay private.
