# Buildwise — MVP Product Requirements & Architecture
**Version 1.0 proposal | 17 December 2026 | Phase 1A**

Companion: BUILDWISE-MASTER-CURRICULUM.md. This specification implements the newly requested early-MVP plan while the founding cohort still validates the business. It supersedes the *timing* of the former build-after-Gate-A assumption for a limited private pilot, not the requirement to validate before public launch. All feature and content targets below are proposals; they are not implemented software or verified launch readiness.

## 1. Product definition
Buildwise is a practice-first engineering gym. Learners evaluate realistic code, understand visual technical concepts, make decisions, investigate failures, and use AI responsibly. It targets junior/mid developers who can already build small apps, first in Egypt and the region, English technical content (Arabic community interaction). It is not a syntax course, online IDE, model chatbot, or replacement for engineering judgment.

**Core loop:** discover → join → choose track → unseen placement → recommended practice → visual learning/scenario → submit → feedback → reflect → measure improvement.

### Goals
- One end-to-end self-serve code review loop with trustworthy scoring and feedback.
- Small validated content across the seven pillars, agentic engineering included; extend with reusable templates rather than custom UX per exercise.
- A learner can see weaknesses, act on them, and compare comparable unseen assessments.
- Founder can publish reviewed versions, human-review open responses, resolve disputes and understand aggregate activity.
- Founder/cohort feedback drives scope and priority before public paid launch.

### Non-goals / boundary
No arbitrary code execution, GitHub App or automated repository writes, public leaderboard, payment integration/subscription, team accounts, public certification, in-app community, mobile native app, senior assessments, full Go practice track, live autonomous agent controls, or fully automated AI grading. Invite-only pilot, no marketing promises of paid availability or certificates. The existing manual founding cohort is a separate validation stream; its P1/P2 answers and records stay sealed.

## 2. Users and requirements
| User | Need |
|---|---|
| Visitor | Understand value and inspect a safe original demo/catalogue before joining |
| Member | Track choice, placement, practice, evidence-based feedback and improvement |
| Reviewer/admin | Import content, validate keys, review open responses, resolve disputes and publish approved versions |
| Founder | Invite pilot members, see aggregate activation/retention/improvement and control launch |

### Functional requirements
| ID | Requirement | Priority / checkable outcome |
|---|---|---|
| F01 | Public landing and curated curriculum catalogue | Must: clearly describe seven pillars; safe demo only, no fake endorsements/statistics or leaked answers |
| F02 | Invite-based email magic link authentication | Must: verified email, single-use expiring token, secure cookie, logout, invalid/expired invite handled |
| F03 | Onboard active track and display skill-level recommendation | Must: TypeScript/.NET; Go marked planned coding track but comparative lessons open; member consent captured with version |
| F04 | Sealed fresh app placement and retest | Must: assign unseen equivalent form within track; no cohort material; human-only instructions; results flag pending design review |
| F05 | Roadmap, topic catalogue, visual lesson | Must: module status, prerequisites, estimated time, meaningful diagrams plus text alternatives; planned modules not clickable as exercises |
| F06 | Daily Diff review workspace | Must: context, changed files, diff lines (additions/removals marked in text), selection, finding category, explanation, draft save, submit once, accessible keyboard flow |
| F07 | Deterministic review score and explanation feedback | Must: caught/missed/false-alarm counts and reason/fix after finalized submission; separate explanation scores with pending review when human needed |
| F08 | Reusable scenario/incident workspace | Must: structured response fields and evidence, diagrams represented as text or safe rendered diagrams; no execution; human-review queue |
| F09 | Mistake map and reflection | Must: categorized missed findings, what/why/next reflection, next recommended exercise; do not conflate missed bugs and design scores |
| F10 | Progress dashboard | Must: practice history, baseline/retest catch rates and separate design scores with sample sizes, activity and explicit empty/pending state |
| F11 | Admin publishing/review | Must: import private spec, preview sanitized learner view, approve version, publish/unpublish; review responses and disputes, audit trail |
| F12 | Invite-only pilot and activity analytics | Must: invite constraints, member access, minimal first-party event collection, aggregate practice/retention reports |
| F13 | AI explanation score as reviewed assist | Optional: disabled by default until anonymized opted-in human score comparison demonstrates agreed S2 threshold; human final score and dispute path |
| F14 | Capstone and assessment completion | Should: use scenario workflow with private rubric; internal completion record, no formal certification claim |

## 3. User journeys and 18-screen design brief
Visual direction: retain graphite/deep-ink, off-white, electric green and selective lavender. The previous logo/mockups are concept references only, not final assets. The next design stage should deliver a cohesive, premium design system with original iconography and useful diagrams; contrast, responsive layouts and keyboard navigation are mandatory. No decorative filler, false claims or meaningless stats. This list contains 18 distinct pages/workspaces; related states share components.

| # | Screen / route (proposed) | Purpose, core interaction | Priority |
|---|---|---|---|
| 01 | Landing / | Explain outcome; join/invite CTA; real safe preview | Must |
| 02 | Public curriculum /curriculum | Explore seven pillars, topic previews, active vs planned | Must |
| 03 | Sign-in /sign-in | Invite + email magic link, expired/error state | Must |
| 04 | Onboarding /onboarding | Pick TS/.NET, consent preferences, goal | Must |
| 05 | Placement brief /placement | Respect human-only assessment, explain time and privacy, start | Must |
| 06 | Placement workspace /placement/[attemptId] | Unseen diff + short design prompt, draft, submit; no key | Must |
| 07 | Placement report /placement/[attemptId]/result | Separate metrics, level recommendation, pending human score and next action | Must |
| 08 | Learner dashboard /app | Next practice, weekly activity, skill snapshot | Must |
| 09 | Roadmap /app/roadmap | Seven connected pillars, progress and availability | Must |
| 10 | Pillar/module library /app/roadmap/[pillarSlug] | Level filters, module cards, prerequisite/outcome | Must |
| 11 | Visual technical lesson /app/modules/[moduleSlug] | Original diagrams, explanation, decision checklist, start practice | Must |
| 12 | Exercise library /app/exercises | Filter track/type/level, history and recommended practice | Must |
| 13 | Daily Diff workspace /app/reviews/[attemptId] | File navigator, code diff, line selection, finding builder, submit | Must |
| 14 | Scenario workspace /app/scenarios/[attemptId] | Adapt fields for data/tech/design/incident/AE/capstone; submit evidence | Must |
| 15 | Exercise feedback /app/attempts/[attemptId]/result | Revealed findings/why/fix/test or rubric feedback, dispute and reflect | Must |
| 16 | Mistake Map /app/mistakes | Category history, recurring patterns, reflection and suggested practice | Must |
| 17 | Progress /app/progress | Catch trend, design scores, unseen baseline/retest comparison and history | Must |
| 18 | Admin workspace /admin | Content import/version/approval, human scoring queue, disputes, invites, aggregate evidence | Must |

Design requirements across all pages: responsive desktop/tablet/mobile (review workspace may use stacked panes on small devices); persistent navigation for signed-in members; visible focus, logical tab order, status not conveyed by color alone, monospaced readable code, meaningful diagrams with alt text, and empty/loading/error/pending-review states. Use real sample text, clearly illustrative data, and no user-specific answers in previews. Admin controls are never shown to member roles. The component system should support repeated pillar, lesson, scenario and results layouts, not unique duplicated code for 18 pages.

## 4. Scoring and learning integrity
### Daily Diffs
Reuse version 1 existing exercise spec and proof-tested code. Learner response includes file path, inclusive line range, category and explanation. On finalization match a finding when its file/line overlaps a private bug range and category matches primary or allowed alternate. Use deterministic one-to-one matching; one bug credited once, one finding matches at most one bug. Choose maximum-cardinality matching and stable tie-break by bug/finding ID; duplicate findings don't inflate counters. Matched known distractors count as false alarms (at most once per distinct distractor); other unmatched findings are unlisted, not silently punished or credited. Record separate explanation 0/1/2 (0 vague, 1 what, 2 what+why+fix) and human review state. Model cannot change catch/miss. Disputed score creates audit entry and potential regrade, not silent history rewrite.

### Qualitative exercises
Use published rubric version: existing design rubric 5 dimensions each 0–2, troubleshooting rubric 3 dimensions each 0–2; reviewer sets final score and actionable comments. Agentic/capstone use contextualized design rubric. Pending reviews show status, no invented auto scores. Private rubric-specific examples never appear before authorized finalized submission. Provide retry policy: ordinary practice may repeat after feedback, but mark retries as practice; not baseline/retest evidence.

### Placement
Create fresh app-only A/B forms per track (not cohort P1/P2 or public Daily Diff 001), validated for comparable difficulty and similarity of measurement. Assign A/B at random among eligible unexposed members, balance within each track if feasible, then switch to other unseen form after >=4 weeks. Track exposure; do not recycle known forms. Recommend Mid only if catch >=2/3 and design >=6/10, otherwise Junior; before human design grade display provisional/unassessed. Member can choose a different level. Do not combine 0–10 design with 0–6 incident as same percentage. Future placements require more unseen forms.

## 5. MVP architecture
Use original agreed stack: .NET 10 ASP.NET Core minimal API, EF Core/SQLite, Next.js App Router. Proposed modular monolith: Domain, Application, Infrastructure, Api, Web. One origin for frontend/API; retain static export model where practical (dynamic attempt route may use client-side routing with allowlisted fallback; decide before implementation). No SSR requirement if export + client API works; do not place private specs in frontend build. Use the existing Phase 0 tools as source, not a new exercise format. Create solution under a dedicated app/ directory; preserve existing docs and exercises. Separate migrations and content import; run local boot and integration tests.

### Logical data model (proposed, keys UUID or stable typed IDs)
| Entity | Essential fields/relationships |
|---|---|
| User | id, normalized unique email, role, track, recommendedLevel, status, createdAt |
| Invite | id, tokenHash, expiresAt, usesAllowed/usedCount, creatorId, revokedAt |
| AuthToken/Session | token hash, user/invite, expiration, consumed/revoked timestamp; never log secret |
| Consent | userId, purpose, accepted, policyVersion, recordedAt; append-only changes |
| Pillar/Module/Lesson | stable slug, parent, title, objective, visible status, order, prerequisite links |
| ContentVersion | exercise stableId + version, type, track, level, moduleId, public brief/assets, status; immutable after publish |
| PrivateKeyVersion | contentVersionId, schema version, key/rubric/distractor data, protected storage; server-only |
| ReviewApproval | contentVersionId, reviewer, result, checklist/evidence, approvedAt |
| Attempt | userId, contentVersionId, kind, status, startedAt, submittedAt, attemptOrdinal, placementFormId, AIAllowed, idempotency key |
| Finding | attemptId, findingId, file, from/to, category, explanatory text; unique per finding ID |
| StructuredResponse | attemptId, type, field values, evidence references, schema version |
| Score/ScoreRevision | unique attempt score revision, algorithm/rubric version, caught/missed/false alarms, explanation scores, qualitative item scores, reviewer, status, submittedAt |
| Reflection | userId, attemptId, missed category/bug reference, why, nextAction, createdAt |
| Dispute | userId, attemptId/findingId, reason, state, resolution and reviewer |
| PlacementAssignment | userId, track, form and exposure, baseline/retest role, selectedAt, UNIQUE(userId,formId) |
| ActivityEvent | userId (internal), eventType, occurredAt, minimal safe metadata |
| AuditEvent | actor, action, entity/version, timestamp, change reason; no answer text or secrets in logs |

Constraints: contentVersion stable ID + version unique; published immutable; attempt one finalization with idempotency; version pin prevents content drift; one-to-one independent catches; unique exposure; private score records accessible only by owner and authorized reviewer; no member data in public Git. Persist time in UTC; display local. Use migrations and test seeded data with synthetic fixtures; backup/restore drill.

### Public vs private content boundary
Existing converter writes private/exercise-specs. It contains source code, bug anchors, why, fix, distractors and explanation rules. Import in backend/admin-only path from authorized private directory; validate schema/version, exercise inventory, refs, source and line metadata. Store learner-facing prompt/file/diff in sanitized projection separate from key. Define explicit allowlist DTOs; **never** serialize original full spec, key or rubric-specific answers to member endpoints; frontend export, caches, logs and preview/demo must contain no keys. Only reveal authorized result feedback post-submit (placement-specific answer reveal deferred until no other pilot placement exposure can be spoiled; show scores with no answers before retest). Answer keys remain private, tracked-source guard fail closed.

### API surface (contracts to lock before parallel build)
| Method + resource (prefix /api/v1) | Access | Notes |
|---|---|---|
| POST /auth/request-link ; POST /auth/consume-link ; POST /auth/logout | Public/authorized | Rate limit; expiring single-use link; safe errors; cookie + CSRF |
| GET /me ; PATCH /me/preferences ; POST /me/consents | Member | Track and consent; no role escalation |
| GET /catalog ; GET /modules/{slug} ; GET /exercises | Public/member sanitized | Only intended visibility; filtered published content |
| POST /placements/start ; GET /placements/{id} | Member owner | Server chooses unseen form, pin version, safe projection |
| POST /attempts ; GET /attempts/{id} ; PUT /attempts/{id}/draft | Member owner | Validate applicable track, range, categories, structured response |
| POST /attempts/{id}/submit ; GET /attempts/{id}/result | Member owner | Idempotent, transactional, immutable; result pending/reveal policy |
| POST /reflections ; GET /mistakes ; GET /progress | Member owner | Separate metrics and history |
| POST /disputes | Member owner | Flag finding/score and audit |
| POST /admin/import ; GET /admin/content ; POST /admin/content/{id}/approve ; POST /admin/content/{id}/publish ; POST /admin/content/{id}/unpublish | Admin | Validate input, review and version before publication |
| GET /admin/reviews ; POST /admin/reviews/{id}/score ; POST /admin/disputes/{id}/resolve | Authorized reviewer/admin | Rubric score validation, audit revisions |
| POST /admin/invites ; GET /admin/analytics | Admin | Invite access, aggregate event data |

Use versioned contracts and OpenAPI; common RFC-style problem details, pagination, timestamps, and explicit state. Document request/response DTOs in implementation before assigning frontend. Expose zero secret material in client bundle/API; enforce authorization server-side even for direct requests.

## 6. Security, privacy and AI
- Invite-only auth with hashed expiring token, secure HttpOnly SameSite cookie, TLS; CSRF on mutations, server-side role/ownership checks, rate limits, input validation and audit.
- Use parameterized data access and safe Markdown/diagram rendering; no arbitrary shell/JS/user code execution, no raw HTML from lessons/submissions, no external uploads by default.
- AI scoring feature flag OFF for pilot baseline until S2 validation: >=80% exact agreement on opted-in anonymized human-labeled caught bugs, measured actual cost per submission and selected model. Use existing offline evaluator; synthetic tests are not evidence. Only send explicitly consented minimum data, remove identity/links, avoid direct keys outside authorized path, cache by submission/model/rubric version and require human final review.
- Private keys, member records and score workbook remain ignored, not committed; retain existing pre-push guard. Add tests for unauthorized access and accidental projection leakage. Use synthetic fixtures for public tests.
- Data retention and deletion policy before live pilot; avoid third-party analytics. Export/delete user data through documented founder workflow, maintain lawful retention needs with advisor if applicable. No unapproved data migration from cohort.

## 7. Validation and success
Private pilot target (proposed): 10–25 accepted test members, measure 4 weeks. Keep recruitment/consent, senior approval and safe release gates separate from software implementation. Earlier roadmap targets remain validation hypotheses rather than guarantees:
- Activation: >=60% invited/sign-up active members complete placement and one exercise within 48 hours (define denominator precisely in report).
- Retention: >=40% of week-1 active members active in week 4; weekly active = finalized exercise/placement, no page-view inflation.
- Improvement: +15 percentage points paired catch rate at 4-week unseen retest; separately +3/10 design objective for comparable cohort baseline/final. Report number of paired learners, attrition, track split and uncertainty; no fabricated significance.
- Trust: <=3% accepted disputes per scored finding; audit accepted vs open vs rejected.
- Scope/pay: measure willingness to pay through separate cohort real pre-sale only when founder authorizes; no payments in MVP. Publish commercial offer only after evidence and pricing decision.
- Cost: track human review time and actual model/hosting costs; no AI cost claim until live consented eval.

Events: invite issued, sign-up completed, placement submitted/graded, exercise started/submitted/graded, reflection saved, dispute accepted, retest completed. Use minimal data and report anonymized aggregate stats.

## 8. Acceptance tests / release gate
- Auth: invalid/expired/reused links rejected, admin roles isolated, CSRF controls; direct URL/API cannot access other learner's results.
- Content: reviewed version import validates; cannot publish draft without approval; version pinned; unpublished inaccessible for new attempts; all 15 existing private exercise specs remain intact; fresh app placements separate.
- Review: selected ranges valid; duplicate findings don't inflate metrics; known distractor/unlisted distinct; fixture with 3 known bugs matches expected counts; submitted attempt immutable and retry idempotent; key absent from pre-submit API, HTML/build/logs/results for wrong owner.
- Placement: distinct unseen A/B forms, human-only notice, no answer reveal until eligible, pending design score, correct level recommendation, paired retest report. No reuse cohort forms.
- Scenario: valid required fields, structured rubric reviewer, human feedback audit, learner pending/result and dispute states.
- Progress: catch trend denominator correct, retries excluded from comparable baseline, missing data/empty states honest; reflection creates next-action view.
- UI: all 18 routes/pages have meaningful states (not placeholders presented as working), mobile/keyboard/focus/contrast tested, diagrams have alt text, code visually/semantically differentiates addition/removal.
- Operational: end-to-end two-account member/admin dry run, backup/restore, privacy guard regression, targeted unit/integration/end-to-end tests; no generated assets/keys/member data tracked. Founder signs off remote deploy/invite and senior content approval.

**Technical MVP complete ≠ business validated.** Gate A remains evidence for go/change/stop and public roadmap/payment choices; the founder's early-start decision permits a small private implementation now, not premature public launch.

