# Cohort 1 decision: what the app builds first

Copy this to `private/cohort-1-decision.md` (never commit the filled copy) and put the private marker line at the very top. Fill every value from the `Summary` sheet of `private/cohort-1-scores.xlsx`; the keys are given in brackets.

## The bars

| Question | Result | Bar | Met? |
|---|---|---|---|
| Do people finish? [`completion`] | | ≥ 60% | |
| Do they improve? Catch rate [`catch_delta_avg`] | | +15 points | |
| Do they improve? Design [`design_delta_avg`] | | +3 of 10 | |
| Will they pay? Share of finishers [`presale_share_of_finishers`] | | ≥ 25% | |
| Will they pay? Payments [`presale_payments`] | | ≥ 5 | |
| Does the group live? Week 6 [`activity_w6`] | | ≥ 50% | |

## Ramadan split

| | Weeks 1–4 | Weeks 5–8 |
|---|---|---|
| Submission rate [`submit_rate_w1_4`, `submit_rate_w5_8`] | | |
| Activity rate [`activity_w1_4`, `activity_w5_8`] | | |

If weeks 5–8 dropped but weeks 1–4 were strong, treat a missed completion bar as a calendar problem first, not a roadmap problem.

## Which stage first

| | Stage | Usefulness (1–5) | Difficulty (1–5) |
|---|---|---|---|
| Most useful [`top_stage_1`] | | | |
| Second [`top_stage_2`] | | | |
| Judging code (default) [`useful_w1`, `hard_w1`] | Judging code | | |

**Override check** [`override_candidate`]: another stage goes first only if it beats Judging code by **0.5** or more on usefulness **and** members showed real improvement on it (look at its scores across the weeks and the mistake map). Otherwise the default stands: placement + Daily Diffs.

- Override candidate:
- Did it show improvement? (evidence):

## Decision

What the app builds first, in one sentence, and why.

## If a bar was missed

| Missed bar | Then |
|---|---|
| Completion | Shorten the weeks and run cohort 2 |
| Improvement | Fix the exercises before building anything |
| Paying | Test approach B's price on a landing page before building anything |

## What we learned

The three most common mistake categories [`mistakes_*`], the best quotes (anonymised, or named only with `consent_named`), and what to cut.
