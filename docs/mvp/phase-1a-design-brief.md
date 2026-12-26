# Phase 1A design gate: 18 views

Status: design specification for review; no frontend implementation
Source: BUILDWISE-MVP-PRD.md route map and BUILDWISE-PHASE1-EXECUTION-HANDOFF.md

## Shared visual and interaction rules

- Use one shell: graphite/deep-ink navigation, off-white work surface, electric-green primary action, lavender for secondary emphasis. Use an original abstract Buildwise mark; do not imply certification, payment, or public-launch readiness.
- Every frame is individually readable at the same desktop size. Use real illustrative content from cleared public/planning metadata only. Never show answer keys, private specs, cohort P1/P2, member data, or fabricated success metrics.
- Signed-in views expose role-appropriate navigation. Admin controls never render for learner/reviewer roles.
- All async views define loading, empty, error, pending-review, and validation behavior where applicable. Status must be conveyed by text and icon as well as color.
- Keyboard order follows visual order; every control has a visible focus state; dialogs trap focus and announce errors; code and diagrams have text alternatives; color contrast meets WCAG AA.
- Responsive baseline: desktop frames for all views; tablet/mobile variants for onboarding, placement workspace, Daily Diff workspace, scenario workspace, results, mistake map, progress, and admin. On narrow screens, panes stack and actions remain reachable without horizontal scrolling.

## Route map and frame requirements

| # | Route | Role | Primary purpose and illustrative content | Required states |
|---:|---|---|---|---|
| 01 | `/` | Public | Explain the practice outcome with a safe review-diff preview and invite CTA. | loading preview; unavailable preview; error; validation for invite CTA |
| 02 | `/curriculum` | Public | Seven-pillar catalogue with active, planned, and unavailable labels; show one real concept preview per cleared pillar. | loading catalogue; empty/filter result; error; planned-content explanation |
| 03 | `/sign-in` | Invitee/member | Accept invite and request email magic link. | initial; sending; expired link; invalid link; rate-limit/error; validation |
| 04 | `/onboarding` | Member | Select TypeScript or .NET, goal, level preference, and consent choices. | loading invite; validation; consent explanation; saved; error |
| 05 | `/placement` | Member | Explain human-reviewed unseen assessment, time/privacy, and start action. | loading; unavailable/pending assignment; error; confirmation validation |
| 06 | `/placement/[attemptId]` | Member | Unseen diff plus short design prompt, findings draft, and submit. Never expose a key. | loading; autosave; empty draft; validation; submit error; submitted/pending review |
| 07 | `/placement/[attemptId]/result` | Member | Separate deterministic catch and design metrics, provisional recommendation, pending human score, and next action. | loading; pending human review; partial result; error; disputed/updated result |
| 08 | `/app` | Member | Next practice card, weekly activity, skill snapshot, and honest pending states. | loading; new member empty state; active state; error; no recommendation |
| 09 | `/app/roadmap` | Member | Seven connected pillars with progress and availability; planned items visibly unavailable. | loading; empty progress; error; locked/planned states |
| 10 | `/app/roadmap/[pillarSlug]` | Member | Level filters and module cards with prerequisites, outcomes, and estimated time. | loading; no matching modules; error; locked prerequisite state |
| 11 | `/app/modules/[moduleSlug]` | Member | Original visual lesson: ERD, decision matrix, architecture/data flow, log/trace, or agent-workstream diagram plus checklist. | loading; missing lesson; error; completion validation; lesson unavailable |
| 12 | `/app/exercises` | Member | Filter cleared exercises by track/type/level; show history and recommended practice. | loading; empty filter result; error; locked/unreviewed content state |
| 13 | `/app/reviews/[attemptId]` | Member | Daily Diff workspace: file navigator, readable diff, line selection, finding builder, evidence, submit. | loading; autosave; no files; validation for line/category/evidence; submit error; pending review |
| 14 | `/app/scenarios/[attemptId]` | Member | Structured scenario workspace for data, technology, design, incident, AE, or capstone evidence. | loading; empty draft; field validation; save error; submitted/pending review |
| 15 | `/app/attempts/[attemptId]/result` | Member | Reveal finalized findings/why/fix/test or rubric feedback, dispute action, and reflection prompt. | loading; pending human score; finalized; dispute submitted; error; reflection validation |
| 16 | `/app/mistakes` | Member | Mistake Map by the eight categories with recurring patterns, reflection, and suggested next practice. | loading; no mistakes; error; insufficient-data explanation; reflection validation |
| 17 | `/app/progress` | Member | Catch trend, design scores, unseen baseline/retest comparison, exposure history, and denominators. | loading; no paired retest; error; pending human scores; insufficient-data state |
| 18 | `/admin` | Founder/admin/reviewer | Content import/version/approval, human scoring queue, disputes, invites, and aggregate evidence. Show import validation and role-scoped actions. | loading; empty queue; import validation errors; permission denied; conflict/version error; pending review; error |

## Review checklist

- [ ] Each route has one individually readable desktop frame and a linked responsive frame where required.
- [ ] Frames 06, 13, and 14 show actual review/scenario concepts rather than decorative placeholder cards.
- [ ] Frame 11 includes an original diagram with a text alternative; frame 18 shows import validation, review ownership, and audit status without answer content.
- [ ] Placement and baseline/retest screens explicitly state that cohort P1/P2 and public DD-001 are not reused.
- [ ] AI score areas show disabled or pending states until consent and the S2 evidence gate are satisfied.
- [ ] Loading, empty, error, pending-review, and validation states are reviewed for every applicable route.
- [ ] Keyboard navigation, focus visibility, contrast, semantic headings, labels, and non-color status cues are checked at desktop and mobile widths.
- [ ] Route map is reconciled with the approved first vertical slice before any frontend code is written.

## Gate

This document is a design input and review checklist. It does not claim that visual frames exist or that the MVP is implemented. Frontend coding starts only after founder approval of the frames and the technical contracts.
