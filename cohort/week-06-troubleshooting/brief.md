# Week 6: Troubleshooting

## Goal
Troubleshoot a real production problem: start from a complaint, read the evidence, find the root cause, fix it so it can't come back, and write it up so the team learns from it.

## Exercise
**The complaint.** On Tuesday, February 9, two patients arrived for Dr. Mona Ezzat (doctor 3) at 10:20, and both had a confirmation message. Reception says this "happens a few times a week, mostly on busy mornings". The team's first guesses were "the database is slow" and "the email job is flaky".

You get:
- the clinic booking API in your track: `app-ts/` (TypeScript / Node) or `app-dotnet/` (C# / .NET);
- `logs/app.log`: the production log from that morning (about 300 lines, one JSON object per line; times are UTC, Cairo is UTC+2). It also has lines from parts that aren't in your repo (the gateway's access log, health checks, the reminder-email job); the repo is only the booking API.

Steps:
1. **Find the root cause.** Use the log to find what happened to doctor 3's 10:20 slot, then find the code that allowed it. Don't stop at the first odd thing you see in the log.
2. **Reproduce it** with an automated test that fails today.
3. **Fix it** so the test passes, without breaking the existing tests. The fix should hold in production, not only in your test.
4. **Write a postmortem** with `templates/postmortem.md`.

## What to submit
Your postmortem (a Google Doc link) and the link to your **private repo** with your test and fix, in the week-6 **submission form**. Make the private repo with GitHub's **Import repository**, as in the handbook. Don't post answers in the thread; after Thursday, the organizer shares submissions with your peer reviewers.

## Time budget
About 2–3 hours (Ramadan): about 45 minutes to find the cause, an hour to reproduce and fix, 30 minutes for the postmortem.

## How it's scored
`rubrics/troubleshooting.md`: root cause found, with evidence (0–2) · fix correct, proven by a failing-then-passing test (0–2) · postmortem quality (0–2).

## Mistake log
After Saturday's call, log what slowed you down or misled you with `templates/mistake-log.md`.

## Due
Submission: Thursday Feb 18. Peer reviews: Friday Feb 19. Call: Saturday Feb 20, after iftar (about 9–10 pm Cairo). Mistake log: Sunday Feb 21.
