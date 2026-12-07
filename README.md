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

## Plan

Interviews → cohort set-up → 9-week founding cohort → decide which stage the app builds first.
Design: [`docs/superpowers/specs/2026-12-07-founding-cohort-design.md`](docs/superpowers/specs/2026-12-07-founding-cohort-design.md).

| Dates | Step |
|---|---|
| 2026-12-08 → 12-14 | Interviews (`research/interview-script.md`); ask the seniors |
| 2026-12-15 → 2027-01-03 | Set-up: group, sign-up form, placement diffs, weeks 0–3 content |
| 2027-01-04 | Week 0: placement |
| Jan 11, 18, 25, Feb 1 | Weeks 1–4: judging code, data, choosing tools, system design I |
| Feb 8, 15, 22, Mar 1 | Weeks 5–8 (during Ramadan): system design II, troubleshooting, capstone, final check |

## Keeping private material private

The repo is public. Answer keys, model answers and member data live in the git-ignored `private/` folder, and every private file starts with the private marker on its first line. Enable the pre-push check once per clone:

```
git config core.hooksPath tools/hooks
```

`tools/check-private.sh` blocks a push if anything under `private/` or any marked file is tracked.
