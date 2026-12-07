# Week 3: Choosing tools

## Goal
Choose languages, frameworks and services for reasons you can defend, and spot when a proposed stack doesn't fit the team or the problem. "What's popular" and "what the AI suggested" are not reasons.

## Exercise

### Part 1: Write a decision record
The clinic app from week 2 now needs **real-time notifications**: reception should see new and cancelled bookings within a few seconds, without refreshing. The team is 3 developers; the app is a single web server with one relational database; hosting is one small cloud VM.

Write a decision record with `templates/decision-record.md`. Consider at least three options (for example polling, Server-Sent Events, WebSockets, a hosted push service) and choose one.

### Part 2: Critique an AI-proposed stack
The same team asked an AI assistant how to build the clinic app. It answered:

> "Use a microservices architecture: separate services for patients, doctors, appointments and notifications, each in its own container, orchestrated with Kubernetes. Use MongoDB for flexibility and Kafka for events between services. Add Redis for caching and an API gateway in front. This gives you scalability and independent deployments."

Write a one-page critique: what fits, what doesn't, what it would cost this team, and what you'd propose instead.

## What to submit
One Google Doc with the decision record and the critique, link posted in the `#week-03` thread.

## Time budget
About 3–4 hours: about 2 hours for the decision record, 1–2 hours for the critique.

## How it's scored
`rubrics/design.md` (0–10). Full marks tie every choice to the team's real constraints (size, skills, budget, scale) and name what would make you change your mind.

## Mistake log
After Saturday's call, log what you missed with `templates/mistake-log.md`.

## Due
Submission: Thursday Jan 28. Peer reviews: Friday Jan 29. Call: Saturday Jan 30. Mistake log: Sunday Jan 31.
