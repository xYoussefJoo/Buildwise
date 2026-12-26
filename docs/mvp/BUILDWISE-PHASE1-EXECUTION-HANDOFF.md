# Buildwise — Phase 1 implementation handoff
**Version 1.0 proposal | 17 December 2026**

Inputs: BUILDWISE-MASTER-CURRICULUM.md, BUILDWISE-MVP-PRD.md, BUILDWISE-MVP-CONTENT-CATALOG.json. The new founder direction is an early, narrow private MVP while the founding cohort continues. Do not claim public launch readiness or expose cohort placements. Existing Phase 0 findings, privacy guards and exercise tooling remain authoritative unless a written founder decision changes them.

## 0. Gate: Phase 1A review (now)
Founder reviews curriculum, MVP features and design scope. Reconcile this proposal with docs/superpowers/specs/2026-12-07-webapp-roadmap-design.md and readiness report; record explicit early-start decision, active tracks (TS/.NET), Go comparative content, no paid release, senior difficulty deferred, private answer keys and no app/cohort placement overlap. No edits to original docs without controlled integration. Existing GitHub release/approval and cohort enrollment gates remain independent. Save these reviewed handoff files under docs/mvp/ when working in the repo with write permission; catalog is public planning metadata, not an answer-key import.

## 1. Design stage (before frontend coding) — 18 views
Design a premium, coherent interface suited to engineering work: original abstract Buildwise logo/wordmark, fresh purposeful layout, graphite black, off-white, electric green, subtle lavender. Preserve color identity from prior mockups but improve typography, density, affordances, navigation, responsive behavior and accessible contrast. Don't blindly copy earlier screens. Brand and data examples are concept choices, not official metrics.
- Wave A: 01 public landing, 02 public curriculum, 03 invite/sign-in, 04 onboarding, 05 placement brief, 06 placement workspace, 07 placement report.
- Wave B: 08 dashboard, 09 seven-pillar roadmap, 10 pillar/module library, 11 visual lesson, 12 exercise library, 13 Daily Diff workspace, 14 structured scenario workspace, 15 results.
- Wave C: 16 Mistake Map, 17 progress, 18 admin.
Produce individually readable desktop frames at a consistent size, not a tiny collage; use common header/nav/components. For each learning visual, show the actual concept (review diff, ERD/document, decision matrix, architecture/data flow, log/trace, agent workstreams and Git/CI pipeline). Design responsive variants for the most complex workspace, plus loading/empty/error/pending/validation states. Review all 18 against the route map and actual content. Do not build a landing claim of certification, paid features, imaginary customer data or seven completed content tracks where unavailable.

## 2. Architecture gate and contracts
Lead reads AGENTS.md, git status, all inputs and current design docs. Confirm versioned content import from tools/exercise-spec, private/public data separation, DB schema, identity/auth, DTO/OpenAPI contracts, role/owner tests, acceptance criteria. Choose concrete project names under app/ to avoid changing exercise repos. Frontend can use contract fixtures with synthetic data while backend implements real endpoints. No shared schema/interface edits by multiple agents; lead owns contract changes and review.

## 3. Implementation milestones (estimated sequence, not delivery promise)
| Sprint / gate | Goal | Key result |
|---|---|---|
| 1 | Requirements and design | Approved spec, content catalog, 18-screen visual design, DTO contracts, decision record, test/fixture plan |
| 2 | Foundation | .NET app structure, EF/SQLite migrations, auth/role/invite, admin import and sanitized content projection; Next.js shell with fixtures |
| 3 | First vertical slice | Real app onboarding, roadmap/module catalogue, new app placement, at least one cleared DD pair, draft/submit, deterministic score, feedback |
| 4 | Expand learning | Scenario/incident and agentic submission/rubric workflow; two shared modules first, rest of cleared inventory next; human review queue, disputes |
| 5 | Improvement + hardening | Mistake map, reflection, progress/paired retest, admin audit/analytics, E2E/security/privacy/accessibility/backup tests |
| 6 | Private beta | Founder-approved release, verified senior content, two-account dry run, limited invites, measured activation and 4-week retest; no public payment |

The first vertical slice is mandatory before expanding content. If senior capacity or environment blocks release, keep affected modules planned/draft; report blocker rather than fabricate sign-off.

## 4. Parallel orchestration for Codex + Gemini
Use one lead orchestrator. Assign real subagents only where available, with narrow file ownership; time-box exploratory work. Worktrees/scratch for branch-changing tasks; preserve uncommitted changes, never copy actual member data to agents, use synthetic fixtures. Review dependencies before launching. Use backend and frontend workstreams in parallel only after DTOs are explicit; integrate in small verified changes.

| Workstream | Suggested ownership | Dependency and acceptance |
|---|---|---|
| Lead / architecture | repo instructions, docs/mvp, architecture decisions, shared API contracts, CI integration | Locks contracts first, resolves integration, approves version decisions; all tests + clear reports |
| Content team | catalog planning metadata, learning visuals briefs, approved private content import requests | Parallel by pillar; original scenarios + review checklist; senior signs, no invented content evidence |
| Backend A | app/src/Domain + Application for content, attempts, scoring, reflections | Use agreed contracts; deterministic matching and one-to-one tests |
| Backend B | app/src/Infrastructure + Api for migrations, auth, endpoint authorization/import/admin | Freeze DTOs with lead; test single-use links, role/ownership, key protection and imports |
| Frontend (Gemini or Codex) | app/web/ | Approved design and contract fixtures; actual route states, accessible responsive components; backend contracts consumed unchanged |
| Verification | app/tests/ and lead-approved isolated QA fixtures | Test auth/privacy/scoring, placement, scenario states, E2E and no key leaks; no duplicate implementation |
| Founder/senior reviewer | launch permissions, approved curriculum/scenario review, invite cohort | Human external actions never auto-completed or performed without authorization |

Backend A/B boundary must be agreed exactly before edits; agents should not independently change shared migration or API contract. One agent owns migrations. Use mock data while waiting for backend but replace all mock routes/data in end-to-end gate; label demos explicitly. Use prior Phase 0 test evidence, rerun affected suites and full integration gate.

## 5. Ready-to-use lead agent kickoff prompt
```text
You are Buildwise lead engineer. Read docs/mvp/BUILDWISE-MASTER-CURRICULUM.md, BUILDWISE-MVP-PRD.md, BUILDWISE-MVP-CONTENT-CATALOG.json and this execution handoff (or the provided files). Inspect current repo README, Phase 0 readiness, exercise-spec and privacy guard. The founder permits planning and a narrow private MVP early while continuing external cohort validation. Do not claim public launch readiness.

Complete Phase 1A review first: verify requirements, reconcile any conflict with repo instructions, document assumptions, confirm content boundaries and define stable DTOs/schema. Wait for founder approval of design/architecture before any implementation wave that depends on them.

Then implement the first vertical slice, not all seven pillars at once. Spawn bounded parallel agents for reviewed content, backend domain/application, infrastructure/API, frontend using contract fixtures, and independent QA. One owner for shared API contracts/migrations and repo integration. Use synthetic data; no private answer keys, member data or secrets in Git or frontend bundle/logs. Reuse versioned Phase 0 converter rather than rebuilding it. Never expose cohort placement P1/P2; author fresh equivalent app placements. Keep automatic live AI scoring disabled until S2 is supported by real consented evaluation. Go is decision-content only in MVP.

Prioritize invite auth, track/placement, first DD pair, deterministic learner-owned submissions/results, reflection and admin publication; then expand with scenario and human rubric review. Use design reference for the 18 routes but keep first slice accessible and functional. No payments, arbitrary code execution, GitHub App, external publication, public credentials or mock success metrics.

After each milestone, run targeted tests, record real evidence (not just checkboxes), report missing content review/security/network blockers, and integrate only reviewed changes. Preserve original repo and intentional planted defects. No unauthorized remote pushes or production changes. Report actual implemented routes, tests, acceptance criteria, limitations and next tasks.
```

## 6. Decisions needing founder approval
- Early private MVP schedule (already requested, precise timing/commitment not set).
- Content backlog and first-wave focus; Go coding track deferred (proposed).
- Minimum fresh app placement pool: two per track for one retest, third before another retest; senior approval; avoid cohort P1/P2.
- Pilot remains invite-only, free/no integrated payment; commercial Gate A and pre-sale stay separate.
- Brand refinement and individual 18-page design frames before frontend code.
- Hosting/email provider, budget, content reviewers and retention policy. No public credential or accreditation claims.

## 7. Definition of Done — Phase 1A
Master curriculum, PRD including route/data/API/scoring contracts, and public planning catalog are delivered and internally consistent. User approves revisions and design brief. Next stage is visual UI/UX design and technical contract finalization; actual application development is not represented as completed by these files.

