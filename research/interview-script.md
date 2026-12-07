# Week-1 interview script

> **Not used (founder, 2026-12-07).** Replaced by direct recruiting (`cohort/messages/recruit.md` + the sign-up form). The cohort measures finishing, improvement and paying; public data covered the pain and the stack. Kept for reference.

**Goal:** answer what desk research could not (see `2026-12-05-desk-research.md` → "What desk research cannot answer"), and pick the stronger of two angles.

| Angle | Who | Why they would pay |
|---|---|---|
| **A: Employed junior** | 0–3 years, has a job, uses AI daily | Grow at work: fewer review comments, fewer incidents, promotion |
| **B: Job seeker** | 0–3 years (or a final-year student), looking for a job now | Pass the new "review / fix AI code" interview rounds (Canva, Sierra, Jane Street, HackerRank and CodeSignal tests) |

Everyone gets the **same core questions**, so the two angles can be compared. Each angle then gets its own block.

## Who to interview (10–12 total)

| Group | Count | Note |
|---|---|---|
| Angle A juniors | 4–5 | At least 2 strangers (LinkedIn, Discord, Facebook dev groups) |
| Angle B job seekers | 4–5 | At least 2 strangers |
| Leads / managers | 2–3 | Also helpers: they write and rate the first Daily Diffs |

## Rules

- Ask about **the past**, not opinions about the future. "Tell me about the last time…" beats "Would you…?"
- **No pitching until the last 5 minutes.**
- Shut up and let silence work. Write the best quote word for word.
- 25 minutes. Fill in the tracking sheet within one hour.

## Outreach message

> Hi [name], I'm researching how developers deal with AI-written code at work and in interviews. Could I ask you a few questions for 20 minutes? I'm not selling anything. I'll share what I learn.

## Core questions (everyone, ~12 min)

1. Role, years of experience, **stack (main language and framework; this picks the cohort's code track)**. Employed or job hunting? Which AI tools do you use, and roughly how much of your code do they write?
2. **"Tell me about the last time a reviewer, a test, or an incident caught something in code an AI wrote for you. What was it, and what happened next?"**
3. "When you get a 150-line AI diff, what do you actually do before you commit? Walk me through yesterday."
4. "What learning or practice products have you paid for in the last 12 months? With whose money? What made you cancel?"
5. "Why wouldn't you just ask Claude or ChatGPT to make buggy PRs for you to review?"

## Angle A block: employed junior (~5 min)

6. "What do your seniors comment on most in your PRs? Has any of it been about AI-written code?"
7. "What would have to change for you to get promoted? Who decides that?"
8. "Does your company have a learning budget? What has it paid for? What would your manager need to see to approve something new?"

## Angle B block: job seeker (~5 min)

6. **"Have you had, or are you preparing for, an interview round where you review or fix AI-generated code? How did you prepare?"**
7. "What are you paying for right now to prepare for interviews (LeetCode, courses, mock interviews)? How much per month?"
8. "Which part of the hiring process are you failing or worried about most?"

## Lead / manager block (replaces 6–8 for this group)

6. "How much reviewer time per week goes into explaining or redoing juniors' AI-written PRs?"
7. "What do you already pay for to train juniors (Udemy, Pluralsight, Secure Code Warrior…)? Who approves it?"
8. "If juniors' catch rate improved by a measured 15 points, would you pay $30 per seat per month? What proof would you need?"
9. *(helpers only)* "Could you write 3 Daily Diffs from bugs you've really seen?"

## Live Daily Diff test (everyone except managers, last ~8 min)

Share one Daily Diff (a 100–200 line PR with 1–3 planted bugs). Say: *"Review this like a real PR. Think out loud."*

Record: minutes taken · bugs caught · bugs missed · false alarms · did they want to write a test?

Then ask:
- "Would you want tomorrow's one? Why or why not?"
- (A) "Would this be worth $15 a month to you?" / (B) "If this matched the interview round you're facing, what would you pay?"
- "Can I add you to the founding cohort? It's free, starts January 4, about 3–4 hours a week." → **this is the cohort sign-up.**

## Tracking sheet columns

`name · angle (A/B/lead) · years · stack · stranger or friend · AI-bug story (yes/no + one line) · paid to learn (what, amount, whose money) · interview has review-AI round (B only: yes/no/unknown) · diff minutes · caught / missed / false alarms · wants tomorrow's (yes/maybe/no) · would pay (amount or no) · joins cohort (yes/no) · best quote (word for word)`

## End-of-week pass bars

| Check | Target |
|---|---|
| Juniors with a concrete, first-person AI-bug story | ≥ 6 of 9 |
| Said "yes" to tomorrow's diff | ≥ 50% |
| Signed up for the founding cohort (incl. referrals) | ≥ 10 by 2027-01-03 (target 20) |
| B: job seekers facing or expecting a review-AI-code round | ≥ 3 of 5 |
| Leads who would pay for measured improvement | ≥ 1 of 3 |

## Picking the angle

| If… | Then… |
|---|---|
| B has more "review AI code" rounds and higher stated spend | Lead with **B** (interview prep). The daily habit becomes the practice plan. → use this angle's pitch to recruit the cohort |
| A has more first-person stories and leads say they'd pay | Lead with **A** and sell to teams. → use this angle's pitch to recruit the cohort |
| Both are weak on paying but strong on "wants tomorrow's" | Run the cohort anyway; the week-8 pre-sale tests prices. |
| Few stories and few want tomorrow's | Stop. Revisit the idea before building. → don't run the cohort |
