# Week 1: Judging code

## Goal
Learn to judge code you didn't write, which today is mostly code an AI wrote. This is the base for every later week: you can't design or troubleshoot well if you can't tell when code is wrong.

## Exercise
Two Daily Diffs in your track (TypeScript / Node or C# / .NET), each a pull request written by an AI coding assistant. Both tracks get the same problems to find, so everyone's scores compare fairly. The links for each track are pinned in `#week-01`.

For **each** diff:
1. Read the folder's `README.md` for context, then review the PR like a real one. Time yourself.
2. Write each finding: **what** is wrong (file and line), **why it matters**, and **how to fix it**.
3. Fork the repo, check out the PR branch, fix what you found, and add **a test that fails before your fix and passes after**.

Look beyond "does it work": security, data, performance, and whether the tests really test anything.

## What to submit
For each diff, a PR **in your own fork** with your fixes and tests. Put your findings and your review minutes in the PR description. Post both PR links in the `#week-01` thread.

## Time budget
About 3–4 hours in total: about 20 minutes to review each diff, the rest for fixes and tests.

## How it's scored
`rubrics/daily-diff.md`: caught, missed, false alarms, minutes, and explanation (0–2 per bug). A fix proven by a failing-then-passing test earns full explanation credit.

## Mistake log
After Saturday's call, log every bug you missed with `templates/mistake-log.md`.

## Due
Submission: Thursday Jan 14. Peer reviews: Friday Jan 15. Call: Saturday Jan 16. Mistake log: Sunday Jan 17.
