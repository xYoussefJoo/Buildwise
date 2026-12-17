# Founding cohort runbook

For the organizer. Follow it every week from 2027-01-04 to 2027-03-07. Spec: `docs/superpowers/specs/2026-12-07-founding-cohort-design.md`. Numbers go into `private/cohort-1-scores.xlsx` (built by `tools/scores-workbook`).

## Before week 0 (by 2027-01-03)

- [ ] **Discord server** with: `#announcements`, `#week-00` … `#week-08`, `#free-topic`, `#mistakes`, and the voice channel `live-call`. Members can post in the week threads; only the organizer posts in `#announcements`.
- [ ] Sign-up form closed. 10–25 members accepted (15 if only one senior agreed). Each is on the `Members` sheet with a `member_id` (M01…), and every accepted member has `consent_reuse = Yes`.
- [ ] **Assign placement forms per track:** within each track, shuffle the members and alternate P1/P2, so P1 and P2 differ by at most one **in each track**. Check `Summary > p1_p2_balanced = OK`.
- [ ] Dry run with 2 test accounts: each can open only their assigned repo, and their scores land in the workbook.

### Recruitment readiness

Run this gate before sending invitations. A draft or placeholder is not evidence that the recruitment gate passed.

- [ ] **Founder inputs:** replace the [link] signup placeholder with the published form URL; confirm the senior reply deadline (the current senior message says 2026-12-12, which has passed) and record the revised deadline before sending any follow-up.
- [ ] **Senior capacity:** record each senior's answer and whether they will score during the cohort; do not treat an unanswered message as approval.
- [ ] **Recruitment copy:** confirm target market, January 4 start, free cohort, 10?25 cap, and pre-sale terms are unchanged before publishing.
- [ ] **Signup form:** test required fields and all three consent choices with synthetic responses; do not collect unnecessary personal data.

### Cohort launch readiness

Run this gate after recruitment closes and again with two test accounts. Record the result beside each item; a draft or placeholder is not evidence that the launch gate passed.

- [ ] **Signup and consent:** close the form at the founder-approved cutoff; assign member_id values M01?M25; accept 10?25 eligible members (cap 15 with one senior); verify every accepted row has consent_reuse = Yes and record consent_claude before any AI scoring.
- [ ] **Discord:** create #announcements, #week-00 through #week-08, #free-topic, #mistakes, and live-call; verify members can post in week threads and only the organizer can post announcements.
- [ ] **Placement assignment:** within each track, shuffle members and alternate P1/P2; confirm Summary > p1_p2_balanced = OK; keep placement answers and repo assignments private.
- [ ] **Private access:** invite each test member only to the assigned private placement repository; check collaborator lists and verify no member can open the other P1/P2 repo.
- [ ] **Forms and links:** test placement, each week-1 Daily Diff submission, weekly design submission, week-6 repository plus postmortem submission, mistake-log, and feedback/retro forms with synthetic responses; confirm every response includes member_id, exercise_id where applicable, track/week context, consent state where needed, and the correct private evidence links.
- [ ] **Scoring:** copy the two test responses into a scratch workbook (never the live workbook); verify Placement, Submissions, Activity, Mistakes, and Usefulness fields land in the mapped columns and Summary recalculates.
- [ ] **Week-0 privacy:** do not discuss or walk through placement answers before the week-8 final check, including in the Saturday call.
- [ ] **Launch blockers:** do not start week 0 until accepted-member consent, Discord setup, private repo permissions, placement assignments, scratch-workbook scoring, and all form tests are recorded.


**Opening a Daily Diff in the public repo** (founder decision 2026-12-08: the code also goes into `main`):
1. push a base branch `practice/<nnn>-base` at the commit the diff branch starts from (the GitHub rule "Practice PRs can't be merged" locks every `practice/**` branch);
2. open the practice PR with that branch as its **base** and add the label `practice: do not merge`; this is the PR members review, and it never changes;
3. merge the same diff branch into `main` (a second PR, or a direct merge), so `main` has the code.

Placement PRs (in the private `buildwise-p*` repos) are different: **never merge those**, because the week-8 retest needs them unmerged.

## Every week

| Day | Do |
|---|---|
| **Mon** | Post the week's brief (`cohort/week-NN-…/brief.md`) in `#week-NN`, plus any repo links. **Audit check:** a member with no submission for two weeks in a row gets one friendly check-in message; if there's still nothing by the next Monday, set `Members > status = Audit`. |
| **Mon–Thu** | Answer questions in the thread. Don't give answers before Saturday. |
| **Thu–Fri** | After Thursday's deadline, share each submission (form answers and private repo) with its 2 peer reviewers; never before. Assign each member 2 peers to review. Score submissions with the rubrics. **Before sending any work to Claude for a first-pass score, check `Members > claude_allowed`.** Only members marked `Yes`, and only anonymised work (no name, no email, no repo URL). A person sets every final score. |
| **Sat** | 60-minute call in `live-call` (weeks 5–8: after iftar, about 9–10 pm Cairo). Walk through the answer, the common mistakes, and 1–2 best submissions (named only if `consent_named = Yes`). Record it for the group. Then fill in `Submissions`, `Activity` (who posted that week) and the scores. |
| **Sun** | Remind members to log mistakes. Copy the form's mistake entries into `Mistakes`. Post the free-topic poll in `#free-topic`. |

## Week 0 (2027-01-04)

- [ ] **Week 0 exception:** no answer walkthrough on the week-0 Saturday call and no discussion of the placement diffs in `#week-00` (keep it announcement-only). Half the cohort gets the other form in week 8, so any discussion spoils it. Use the call to introduce the cohort instead. Members get their own scores privately; the placement walkthrough happens after the week-8 final check.

- [ ] Invite each member **only their assigned repo**, as a read collaborator: `buildwise-p1-ts`, `buildwise-p2-ts`, `buildwise-p1-net` or `buildwise-p2-net` (`Members > track` + `placement_w0`). Check with `gh api repos/xYoussefJoo/<repo>/collaborators` that each repo lists only its own members.
- [ ] Fill in `Placement > w0_caught` and `w0_design` as the answers come in.

## Weeks 5–8 (Ramadan)

- [ ] Calls after iftar. Week-7 defenses run in short slots Tuesday to Friday. The organizer and the seniors **split the defenses equally** (with 2 seniors and 20 members: about 6–7 each).
- [ ] On Monday Feb 15, post the week-7 brief together with week 6, so members have a week to write the capstone doc before the defenses start.
- [ ] Expect lower activity. The decision doc reads weeks 1–4 and weeks 5–8 separately; don't push people beyond the 2–3 hour budget.

## Week 8 (2027-03-01)

- [ ] Remove each member's week-0 repo access and invite them to **the other repo** in their track (`Members > placement_w8`).
- [ ] Fill in `Placement > w8_caught` and `w8_design`, and copy the feedback form's answers into `Usefulness`.
- [ ] After the final call (Mar 6), send `cohort/messages/presale.md` with the blanks filled in. Record each payment in `PreSale` **with its payment reference**.

## After the cohort

- [ ] **Delete the call recordings by 2027-03-09.**
- [ ] Copy `cohort/templates/decision-doc.md` to `private/cohort-1-decision.md` and fill it in from the `Summary` sheet.
- [ ] Bring the decision doc back for the next brainstorm: what the app builds first.
