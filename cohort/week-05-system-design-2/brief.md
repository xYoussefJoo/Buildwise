# Week 5: System design II

## Goal
Take a working design to scale and decide what changes, and what doesn't. Knowing what *not* to add is as important as knowing what to add.

## Exercise
Your clinic app from week 4 is now used by **a chain of 50 clinics**: about 15,000 bookings a day, a burst at 9 am when booking opens for the next week, and patients now use a mobile app too. That's roughly 10× week 4 and more.

1. **Find the first thing that breaks.** Using your week-4 design, say what fails first at this scale and why: the database, the server, the 9 am burst, SMS volume?
2. **Revise the design.** Change only what the new load requires. For each change (a cache, a queue, read replicas, rate limiting, splitting a part out…), say what problem it solves and what it costs.
3. **What stays the same,** and why.
4. **Review 2 peers' week-5 designs** in the thread: one thing that works, one risk they missed.

## What to submit
Your revised design as a Google Doc (a diagram plus about one page), link posted in the `#week-05` thread, plus your 2 peer reviews as replies to their posts.

## Time budget
About 2–3 hours (Ramadan): about 2 hours for the design, 30 minutes for the reviews.

## How it's scored
`rubrics/design.md` (0–10). Full marks: every change is tied to a specific bottleneck, the trade-offs are named, and you didn't add parts the load doesn't need. Peer reviews aren't scored, but they're required.

## Mistake log
After Saturday's call, log what you missed with `templates/mistake-log.md`.

## Due
Submission: Wednesday Feb 10. Peer reviews: Thursday Feb 11. Call: Saturday Feb 13, after iftar (about 9–10 pm Cairo). Mistake log: Sunday Feb 14.
