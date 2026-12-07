# Week 4: System design I

## Goal
Design the system for an app: its parts, how they talk, and where the data lives. This is the first time you put weeks 1–3 together: judging code, choosing data, choosing tools.

## Exercise
Design **version 1 of the clinic booking app** from weeks 2 and 3, for one clinic: 8 doctors, about 300 bookings a day, patients booking on the web, reception and doctors using a web dashboard, SMS reminders the day before.

Produce:
1. **Requirements:** what v1 must do, for whom, at what scale, and what's out of scope.
2. **A diagram** of the parts (clients, server(s), database, background jobs, outside services like SMS) and how they connect.
3. **The main APIs:** 5–8 endpoints with method, path, and what they return (e.g. `POST /appointments`).
4. **One data flow, end to end:** what happens, step by step, when a patient books a slot, including what stops two patients from getting the same slot.
5. **Where it can break:** at least three failures (the SMS provider is down, the database is slow, a double submit) and what your design does about each.

You may reuse your week-2 schema and your week-3 notification decision.

## What to submit
A Google Doc (diagram plus about one page), link posted in the `#week-04` thread.

## Time budget
About 3–4 hours.

## How it's scored
`rubrics/design.md` (0–10). Full marks: a design that a teammate could start building from, with the booking flow safe against double booking and each failure handled.

## Mistake log
After Saturday's call, log what you missed with `templates/mistake-log.md`.

## Due
Submission: Thursday Feb 4. Peer reviews: Friday Feb 5. Call: Saturday Feb 6. Mistake log: Sunday Feb 7.
