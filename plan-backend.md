# Buildwise Round 2 backend plan | 2026-12-26
Completed. See report-backend.md for verification. Tasks 9–12 correspond to vertical slice 3–6.

1. Start with failing result and replay tests. Preserve submit response compatibility, score versioned synthetic content through a private port, store only counts and pending state, and enforce ownership before result access.
2. Test exact serialized learner fields including nested records, then exercise a static source, fixture and log guard with synthetic negative cases.
3. Test repository updates, ownership, session expiry/revocation, placement, reflections and immutable submissions on a fresh SQLite file and reopen. Pin cached EF SQLite 10.0.16 with local-only restore. Apply an initial migration at startup. Keep memory implementations for unit tests.
4. Run failing two-account HTTP scenarios before API wiring, verify the same database after process restart. Review security, standards and task compliance. Run API build, every console suite, Node contracts, PowerShell guard and git diff --check. Record evidence and deviations in both report copies.

No founder decisions, real content, shared documentation, frontend changes, network restore or commit. Use Round 2 field names and leave qualitative and explanation scores null. Claude Security lacks the requested entry, so apply local ECC security-review guidance.

## BW-001 | 2026-12-27 | Synthetic workspace contract

Founder approved the sample v1 contract and Codex ownership of content retrieval and draft discovery. Round 2 remains complete. This follow-up covers contracts only.

1. Add failing public contract tests for owner reads, exact response fields, pin consistency, empty discovery and safe failures.
2. Document the two reads, synthetic examples and unknown-pin handling in docs/mvp/api-contracts.md. Preserve existing draft and submit behavior.
3. Run public checks and record evidence. Leave application implementation, real content and rollout behind their separate gates.

## BW-001 implementation | 2026-12-27

User authorized backend implementation using subagents. Extend Round 2 without replacing existing work.
1. Run red HTTP tests against the baseline using an isolated temporary database.
2. Split content validation, draft repository queries and API integration by file. Use owner-bound keyset pagination and exact learner projections.
3. Rebuild offline, run all seven suites sequentially, public contracts, projection guards and diff checks. Record results and deviations. No frontend, private content, deployment or production migrations.

## BW-00X | 2026-12-27 | Remaining synthetic learner loop

Only BW-001 was formally numbered. Use working IDs for the remaining backend work in the user's first learning experience.
- BW-002 lesson, track variants, catalog, exercise selection and workspace integration.
- BW-003 deterministic matching, draft reconciliation and immutable submission.
- BW-004 feedback, reflection, progress and next action.
- BW-005 invitation eligibility, profile and consent.
- BW-006 fresh placement, resume and pending review.
- BW-007 integration and privacy regression gate plus frontend handoff.
Workers own disjoint files. Write failing tests first, then implement and verify via isolated SQLite and public contract checks. No external delivery, private imports, reviewer/admin role rollout, frontend edits or deployment.

## BW-008 to BW-013 | User approved design, application, reviewer/admin development and commit

Antigravity owns Next.js frontend (008–010 and UI for 011–013). Codex owns server access, review and publishing contracts, progression and verification. Start with denied and allowed synthetic account tests. Isolate roles through server-only configuration, persist reviews and publication events, retain historical content and scores. Run isolated SQLite and contract gates, inspect staged files, commit. No rollout, push, real materials or email delivery.

## BW-014–018 execution | 2026-12-28

Starting HEAD 2696d2a on main, tracking origin/main. Pre-existing unstaged edits: app/src/Api/Program.cs requires revision on attempt draft/submit; app/tests/Api.Integration/Program.cs has a partial foreign-draft request update. Preserve these and fix only with matching tests.

Owners / writes:
- Lead: plan-backend.md, report-backend.md, docs/mvp/api-contracts.md, cross-layer wiring and verification commands.
- A (.NET): app/src/Api/Program.cs and app/tests/Api.Integration/Program.cs (preserve existing edits), app/src/Application/**, app/src/Infrastructure/** and assigned app/tests/Application/**, app/tests/Infrastructure/** for BW-014/016. Work first on revision validation and authenticated content version retrieval.
- B (Next.js): read-only contract gap first, then app/src/Web/** only for BW-017. Agree on versioned module payload with A and C before editing.
- C (curriculum): new docs/mvp/clean-code/** content only for BW-018. Ten ordered lessons, TS/C# parity, learner-safe examples; no scoring keys.
- QA, after C handoff: browser specs/config/package files and app/src/Web/**/__tests__ only for BW-015. Owns browser journey, keyboard, viewport, retry and two-tab cases.

Dependencies: BW-014 regression tests gate integration. C and B inspection proceed independently. C defines curriculum payload with lead/A/B. A then implements versioned published content. B integrates lesson UI after contract. QA runs after route and payload exist. A final independent reviewer audits integrated authorization/privacy.

Acceptance: BW-014 missing/null revision 400, valid zero/current accepted, stale 409, anonymous 401, valid foreign member 403, immutable replay. BW-015 complete synthetic journey with persistence, reviewer feedback, retry progress, keyboard and 1440x900/390x844. BW-016 immutable version pins, unknown/unpublished rejection, historical retrieval, all four pagination IDs. BW-017 accessible lesson states and real API use. BW-018 ten ordered, bilingual-by-language lesson variants and final challenge with Junior/Mid distinction. No private content, real invites, external publication, deployment, commit or push.
