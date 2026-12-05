# Buildwise

The daily gym where developers practise catching what AI gets wrong.

(Working name during desk research: "Dev Workshop".)

**Status:** validation (no product code yet).

## The idea

Junior full-stack developers (0–3 years, TS/React/Node) ship code that AI tools wrote. Buildwise trains the skill that is now scarce: checking it.

**Daily Diff:** each day, a realistic 100–200 line pull request "written by AI" with 1–3 planted defects (security, performance, correctness, accessibility, weak tests). Review it, explain the bugs, fix them, prove the fix with a test. 15–20 minutes, scored on caught / missed / false alarms / time.

Buyers: individuals, teams (engineering managers), bootcamps.

## Layout

- `research/`: desk research (report, quotes sheet, competitor sheet) and the interview script
- `daily-diffs/`: sample Daily Diffs, each a small runnable app with its PR open on GitHub
- `private/` (git-ignored, never pushed): answer keys and the interview tracker
- `docs/superpowers/specs/`: design docs (after validation)
- `docs/superpowers/plans/`: implementation plans (after validation)

## Validation plan (30 days)

| Week | Step | Pass bar |
|---|---|---|
| 1 | Desk research (done), then 10–12 interviews testing angle A (employed junior) vs B (job seeker), see `research/interview-script.md`; seniors write the first 10 Daily Diffs | ≥ 6 of 9 juniors with a first-person AI-bug story; 30 sign up for week 2 |
| 2 | Concierge test: one Daily Diff a day for 10 days, graded by hand | ≥ 40% complete 7 of 10 |
| 3 | Landing page with prices, public "spot the bug" posts | 300 waitlist, ≥ 20 pre-orders |
| 4 | Paid B2B / bootcamp pilots; retest the cohort | ≥ 2 pilots; catch rate +10 points |
