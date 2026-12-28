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

## BW-019–021 repair plan | 2026-12-28

Baseline is commit `76e0d5399d5d9b9606acafa5d841209dfa95ee75` on `feature/bw-014-018-clean-code`; worktree was clean. Existing response contract to preserve/extend:

```json
{
  "items": [{
    "id": "CR", "slug": "code-review", "title": "Code Review",
    "topics": ["testing", "clean-code"],
    "modules": [
      {"slug": "clean-code", "title": "Clean Code: Order Discounts", "status": "published", "synthetic": true, "version": 1},
      {"slug": "how-senior-engineers-review-code", "title": "How Senior Engineers Review Code", "status": "published", "synthetic": true, "version": 1}
    ]
  }], "nextCursor": null, "hasMore": false
}
```

Modules are unique and sorted by slug with ordinal comparison. `GET /api/v1/modules/{slug}` returns the existing module JSON unchanged for its selected current published version. Clean Code progress remains `GET .../progress?version=N` and `PUT .../lessons/{lessonId}/completion` with `{version,completed}`. Registry selection rules: current is the highest published version for a slug; exact historical lookup is by `(slug, version)` and rejects unknown or unpublished pins. No member progress is cached with public metadata. The legacy review lesson remains payload-compatible and keeps its existing local-only step progression behavior.

Ownership before any edits: A owns `app/src/Api/**`, `app/src/Application/**`, `app/src/Infrastructure/**`, `app/tests/Api.Integration/**`, `app/tests/Application/**`, and `app/tests/Infrastructure/**`; B owns all `app/src/Web/**`; C owns `tools/browser-qa/**`, `tools/mvp-contract/contracts.test.mjs`, and new local performance measurement tooling under `tools/browser-qa/`. Lead owns this plan, `docs/mvp/api-contracts.md`, any shared cross-layer integration outside those folders, baseline runs/ports/database, review, and the final report. One coordinator (lead) runs builds and owns local service ports. Workers must not modify files outside ownership or recursively delegate.

Sequence: capture baseline at the fixed commit with a fresh temp DB and synthetic accounts; record route blocked before repair, separately measure direct route, cold/warm catalog/module timing and payload size, request count, viewport and waterfall evidence. Then A writes failing registry, publication and pin tests first; B writes/implements the clickable dashboard→roadmap→Code Review→Clean Code flow, loading/empty/error states and version-aware progress resume against the contract; C writes a click-through test that fails when discovery is absent, retains deep-link coverage, and measures equivalent post-fix paths. Integrate only after handoffs. After edits, add test-only v2 registry fixtures to prove current selection and v1 attempt/progress preservation without publishing fake content. Run all required gates sequentially. Finish with a fresh read-only review and remeasure under equivalent conditions. No SOLID curriculum, commits, pushes, deployment, real accounts, or invitations.

## BW-019–021 execution status | 2026-12-28

- Implemented and integrated all three tickets with the .NET, Next.js, and QA subagents. Published catalog and detail reads use the validated `(slug, version)` registry; version-scoped member progress persists through SQLite reopen and is idempotent. Dashboard → Roadmap → Code Review → Clean Code works from visible controls, and direct links remain supported.
- Ran all seven prescribed .NET suites sequentially; API build passed with 0 warnings and 0 errors. Learner projection and positive/negative controls passed; Clean Code tests passed 2/2; selected public contract tests passed 5/5. Web typecheck, lint, and production build passed. Final production browser run passed with no console/page errors, 403 cross-member denial, zero lesson layout shift, desktop/mobile viewport checks, visible-click and keyboard-only discovery (Tab/Enter plus visible focus), lesson resume, draft resume, and deep-link checks.
- Baseline `76e0d53` could not discover Clean Code from the dashboard (blocked at Code Review); its direct route to first lesson measured 196 ms. Baseline API cold / warm medians: catalog 16.8 / 12.7 ms (271 B), module 18.4 / 9.7 ms (14,281 B). Final production run: dashboard-to-lesson 453 ms; direct-route-to-lesson 342 ms; catalog cold 28.96 ms and five-sample warm median 10.2 ms (393 B); module cold 16.87 ms and warm median 11.4 ms (14,281 B). Other successful post runs had variable warm medians (catalog/module: 13.5/11.9 and 17.7/15.9 ms). The discovery path has no comparable working baseline; these are local observations, not user-scale performance claims.
- Fresh read-only reviewer found no concrete correctness, privacy, or regression defect. The keyboard check is not a full keyboard-only discovery or visible-focus audit, and runtime publication mutations and production capacity remain unmeasured. Keep local data synthetic; private-beta readiness, founder/content approvals, delivery, invitations, and launch authorization remain out of scope. No SOLID, commit, push, or deployment.

## Signup and courses implementation plan | 2026-12-28

Preserve all existing BW-019–021 changes and uncommitted work. Product policy is changed for local implementation only: self-service email/password learner access, immediate course choice, optional preferences/placement/consents, and server-only staff roles. Production rollout/email, real learner data, commits and pushes are excluded.

Agreed API contract for workers:

- `POST /api/v1/auth/signup` and `POST /api/v1/auth/login` accept `{ "email": "learner@example.test", "password": "..." }`. Signup returns 201; login returns 200. Both set the rotating `bw_session` HttpOnly cookie and return only the safe `MemberProfileDto` (same shape as `GET /api/v1/me`), never a session ID or password material. Both mark responses `Cache-Control: no-store`.
- Invalid signup input returns 400 `invalid_request` with safe field validation. A duplicate or reserved legacy/staff email returns the same 409 `account_unavailable` detail to prevent takeover and avoid account-state disclosure. Login failures return a generic 401 `invalid_credentials`; repeated signup/login attempts return 429 `rate_limited` with `Retry-After`.
- Email is normalized for uniqueness; password is never trimmed. Password hashing and verification use ASP.NET Core Identity's `IPasswordHasher<T>`. The signup transaction creates a new stable opaque member ID and credential only if neither a credential nor legacy member identity already owns the normalized email. A role/address collision never links the new account to an old member ID.
- Legacy test-link access is disabled by default. Existing token tests may opt in only with `BUILDWISE_ENABLE_TEST_LINKS=true`, an isolated temp DB, and an in-temp token sink; token endpoints remain unavailable to the normal password learner flow. Logout revokes bearer and/or cookie session and clears the cookie. Cookie mutations reject a present foreign `Origin`; the Next proxy forwards the browser origin.
- Authenticated default destination is `/app/roadmap` (canonical Courses); valid internal course return paths are allowlisted, arbitrary redirect targets are rejected. Guest course routes sign in and return internally. Module version progress remains member-scoped and preserved across course switching/session restart.

Ownership, no overlapping writes: account engineer owns `app/src/Application/Auth/**`, `app/src/Api/Auth/**`, `app/src/Api/Program.cs`, `app/src/Api/OnboardingEndpoints.cs`, `app/src/Infrastructure/Auth/**`, `app/src/Infrastructure/Persistence/{MemberStores,BuildwiseDb,SqliteOnboarding}.cs`, and `app/tests/{Api.Integration,Application/Auth,Infrastructure}/**`. Frontend engineer owns all `app/src/Web/**`. QA engineer owns `tools/browser-qa/**` and the new signup/course public contract assertions in `tools/mvp-contract/`. Lead owns this plan, `docs/mvp/api-contracts.md`, `decisions.md`, cross-owner contract decisions, baseline, final integration/report, and final sequential gate. Workers must preserve all prior edits, not edit outside their ownership, and not recursively delegate. Lead coordinates local builds and ports.

Sequence: reproduce guest token barrier; backend and QA add failing credential/role/privacy/course journey checks first; frontend implements against the contract in parallel; integrate after owner handoffs; fresh read-only review; fix findings and rerun the whole gate. Keep old module progress, attempt, review and publication tests. Fresh browser run uses two new synthetic accounts without invitation variables or a token sink, creates account, opens Clean Code first, completes lesson, switches courses, resumes progress, starts a challenge without profile setup, logs out/in and verifies both course-first orders. Verify invalid login, duplicate/reserved addresses, rate limits, session rotation/expiry/logout, persistence/reopen/upgrade, course privacy and staff isolation. Visual checks include 1440×900 and 390×844, keyboard visible focus, and sanitized screenshots. Record known local timing variance and do not infer production readiness.

### Integrated verification | 2026-12-28

- Auth backend, Web signup/course flow, and QA runner were implemented by the three assigned subagents. Backend and Web typecheck/lint handoffs are green. API build passed Debug and Release with 0 warnings/errors; seven .NET console suites passed sequentially. API Integration includes password login after API restart against the same temp SQLite DB. Infrastructure includes migration preservation and identity takeover rejection. Public contract tests passed 8/8; Clean Code content tests passed 2/2; learner projection positive/negative guard passed; `git diff --check` passed.
- A fresh read-only review found no local auth privacy or learner-flow defect. It identified a production reverse-proxy rate-limit concern: per-IP limits use `Connection.RemoteIpAddress`, so users behind a proxy may share one 10/minute bucket. Keep as a rollout gate; do not trust forwarded client headers without trusted-proxy configuration.
- Production browser QA did not complete. The first runner invocation hit Playwright `EPERM` under the user profile. A permission-approved retry refused to attach because port 3188 was occupied; the script's unconditional `finally` cleanup stops every listener on 3188/5188, not just processes created by that run. Do not retry or stop a listener without identifying and authorizing it. Automatic review rejected another run because that cleanup could terminate an unrelated local service. Therefore responsive, keyboard and journey acceptance is not claimed for this signup/course change.
- No deployment, commit, or push. External email verification/recovery, production proxy setup, and full WCAG/security review remain unverified.

### Developer Academy integration after frontend handoff
Verify live source in an isolated copy, inspect contract and browser failures before changes, limit fixes to QA and proven backend bugs. Exercise production Next and local Release API with fresh SQLite. Record account isolation, lesson resume, draft conflicts, submit, feedback and outstanding UI checks. Leave Web, real services and Git index untouched.

### Final Academy acceptance
Use the user's override for outstanding Web fixes. Test draft recovery after reload first, then preserve local edits in memory, verify latest revision and rerun learner QA. In parallel exercise staff grading, permission boundaries and publishing in isolated synthetic browser QA. Rerun Release tests, contract and privacy checks. No deployment or Git operations that change history.
