# Week 1: Judging code

## Goal
Learn to judge code you didn't write, which today is mostly code an AI wrote. This is the base for every later week: you can't design or troubleshoot well if you can't tell when code is wrong.

## Exercise
Two Daily Diffs in your track (TypeScript / Node or C# / .NET), each a pull request written by an AI coding assistant. Both tracks get the same problems to find, so everyone's scores compare fairly. The links for each track are pinned in `#week-01`.

For **each** diff:
1. Read the folder's `README.md` for context, then review the PR like a real one. Time yourself.
2. Write each finding: **what** is wrong (file and line), **why it matters**, and **how to fix it**.
3. Make a **private repo** from your track's repo (GitHub's **Import repository**; see the handbook), check out the PR branch, fix what you found, and add **a test that fails before your fix and passes after**.

Look beyond "does it work": security, data, performance, and whether the tests really test anything.

## What to submit
For each diff: your findings and review minutes in the week-1 **submission form**, plus the link to your **private repo** with your fixes and tests (add the organizer and the seniors as collaborators). Don't post answers in the thread; after Thursday, the organizer shares submissions with your peer reviewers.

## Time budget
About 3–4 hours in total: about 20 minutes to review each diff, the rest for fixes and tests.

## How it's scored
`rubrics/daily-diff.md`: caught, missed, false alarms, minutes, and explanation (0–2 per bug). A fix proven by a failing-then-passing test earns full explanation credit.

## Mistake log
After Saturday's call, log every bug you missed with `templates/mistake-log.md`.

## Due
Submission: Thursday Jan 14. Peer reviews: Friday Jan 15. Call: Saturday Jan 16. Mistake log: Sunday Jan 17.
