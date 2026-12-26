# Buildwise MVP Vertical Slice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the first private, invite-only vertical slice (invite -> placement assignment -> draft/submit -> deterministic result pending human review -> reflection) on the existing .NET Clean Architecture baseline without breaking MVP safety gates.

**Architecture:** Extend the existing `Domain <- Application <- Infrastructure <- Api` slice in `app/`. Keep domain rules framework-free; put use cases/ports/DTO mapping in Application; keep Infrastructure as in-memory adapters until boundaries stabilize, then swap to EF/SQLite behind ports; keep Api thin (auth, ownership, problem-details, idempotency). No learner DTO may expose private keys, cohort P1/P2, or member PII.

**Tech Stack:** .NET (net10.0 console test projects + ASP.NET Core minimal API), C# records/services, in-memory adapters, git-ignored private content.

**Spec:** `D:\New_Downloads\BUILDWISE-CURRENT-PLAN.md`, `docs/mvp/phase-0-alignment.md`, `docs/mvp/requirements-traceability.md`, `docs/mvp/api-contracts.md`, `docs/mvp/BUILDWISE-MVP-PRD.md`, `docs/mvp/phase-1a-*.md`

## Global Constraints

- Private MVP only; no public launch, no payment integration, no production deployment.
- Active executable tracks TypeScript/Node and C#/.NET only; Go is decision content only.
- Pilot levels Junior/Mid only; Senior deferred. INC-06 level must be reconciled before import.
- Fresh app-only A/B placement forms; never reuse cohort P1/P2 or public Daily Diff 001.
- Keep private keys, cohort/member data, answer material out of learner DTOs, logs, frontend assets, and git.
- Deterministic scoring independent from AI; live AI scoring disabled until real consented S2 evidence + founder approval.
- Phase 0 validation and release gates remain independent (senior sign-offs, remote verify, .NET/NuGet verify, dry-run, etc.).
- Design gate: 18 approved views before frontend coding; contract gate before parallel implementation.

## Review Focus

- Auth/session ownership bypass: a member can read/mutate another member's attempt/placement/reflection by guessing IDs. Expected: 403/404-safe ownership enforcement on every resource.
- Placement reuse leak: same member gets same form on retest or sees cohort/public placement IDs. Expected: unseen A/B assignment recorded; excluded IDs impossible.
- Private-key leakage: learner result/content/attempt DTO or logs include bugs/why/fix/anchors/source refs. Expected: allowlisted DTOs + projection/privacy tests fail on any private field.
- Duplicate/inflated scoring: duplicate findings or repeated submit inflate caught/false-alarm counts or rewrite history. Expected: one-to-one match, idempotent submit, immutable submission.
- Non-deterministic/AI-tainted catch score: catch/miss changes from AI or missing key. Expected: deterministic scorer only; qualitative review stays pending.

## Current Baseline (verified 2026-12-19)

- Exists: `app/src/{Domain,Application,Infrastructure,Api}`; invite request/consume endpoints; placement start; attempt create/draft/submit; reflection save; in-memory auth/attempt/placement/reflection stores; deterministic scorer; console tests.
- Evidence: `dotnet run --project app/tests/*` passed (domain/application/auth/infra/placement-scoring). Work is currently uncommitted.
- Gaps: auth not wired to attempt ownership (API uses `FixedCurrentMember`); no durable sessions/persistence; no private content import/projection; no result/read endpoints; no HTTP integration/privacy tests for two-account flow; no frontend.

### Task 1: Lock gate decisions (founder/lead, doc-only)

**Files:**
- Modify: `docs/mvp/phase-0-alignment.md`
- Modify: `docs/mvp/requirements-traceability.md`

- [x] **Step 1: Record decisions** (exact first-slice content IDs, placement retest timing, INC-06 resolution, reviewer roster, hosting/email, retention, beta timing) as explicit values or `BLOCKED` with owner/date.
- [x] **Step 2: Update traceability statuses** to match repo reality (mark implemented items with evidence paths/commands; keep blocked items blocked).
- [x] **Step 3: Verify** `git diff --check` clean and no private IDs/data added.
- [ ] **Step 4: Commit** `docs(mvp): lock phase-1 gate decisions and traceability`

### Task 2: Wire authenticated ownership into attempt/placement/reflection routes

**Files:**
- Modify: `app/src/Api/Program.cs`
- Modify: `app/src/Api/Auth/AuthEndpoints.cs`
- Modify: `app/src/Application/Auth/AuthContracts.cs`
- Modify: `app/src/Infrastructure/Auth/InMemoryAuthService.cs`
- Test: `app/tests/Application/Auth/Program.cs` (or new API integration test project)

- [x] **Step 1: Write failing test** proving member A cannot read/submit member B attempt and missing/invalid session is rejected.
- [x] **Step 2: Run test to verify it fails** (`dotnet run --project app/tests/Application/Auth --nologo`).
- [x] **Step 3: Implement minimal session resolution** (bearer/session token -> `ICurrentMember` per request; remove fixed local-member for protected routes; safe errors).
- [x] **Step 4: Run tests to verify pass** (auth + application + placement/scoring + `app/tests/Api.Integration`).
- [ ] **Step 5: Commit** `feat(api): enforce authenticated attempt ownership` (deferred: user has not requested a commit; evidence in `report-backend.md` and `C:\Users\Youssef Gamal\.team\report-backend.md`)

### Task 3: Add safe result/read models and deterministic result endpoint

**Files:**
- Modify: `app/src/Application/Contracts.cs`
- Modify: `app/src/Application/AttemptHandlers.cs`
- Modify: `app/src/Application/Scoring/DeterministicFindingScorer.cs`
- Modify: `app/src/Api/Program.cs`
- Test: `app/tests/PlacementScoring/Program.cs`, `app/tests/Application/Program.cs`

- [x] **Step 1: Write failing tests** for result DTO: pending human review, caught/missed/false alarms counts, no answer-key fields; idempotent submit returns same result.
- [x] **Step 2: Run tests to verify failure.**
- [x] **Step 3: Implement** `GetAttemptResult` handler + `GET /api/v1/attempts/{id}/result` returning allowlisted `ResultDto` (`status`, counts, `humanReviewPending=true`, null qualitative scores, no key material).
- [x] **Step 4: Run tests to verify pass.**
- [ ] **Step 5: Commit** `feat(app): add deterministic pending-review result endpoint`

### Task 4: Privacy/projection guardrails

**Files:**
- Create: `tools/mvp-contract/check-learner-projection.ps1` (or extend existing guard)
- Test: `app/tests/Application/Program.cs` (DTO allowlist assertions)

- [x] **Step 1: Write failing test** that serialized learner DTOs do not contain `bugs|why|fix|alsoAccept|sourceRef|answerKey|email` fields.
- [x] **Step 2: Run test to verify failure.**
- [x] **Step 3: Implement** DTO allowlist test + static guard over learner DTO source/fixtures.
- [x] **Step 4: Run test + guard to verify pass.**
- [ ] **Step 5: Commit** `test(privacy): guard learner projections from private fields`

### Task 5: Persistence adapter boundary (after Tasks 2-4 stable)

**Files:**
- Create: `app/src/Infrastructure/Persistence/*` (EF/SQLite adapters) 
- Modify: `app/src/Infrastructure/*`, `app/src/Api/Program.cs`
- Test: infrastructure tests

- [x] **Step 1: Write failing repository contract tests** against port behavior (add/get/update, idempotency key store, ownership).
- [x] **Step 2: Run tests to verify failure.**
- [x] **Step 3: Implement** EF Core SQLite adapters + migration owned by lead; keep in-memory for unit tests.
- [x] **Step 4: Run tests + migration apply on empty local DB.**
- [ ] **Step 5: Commit** `feat(infra): add sqlite persistence adapters`

### Task 6: HTTP integration + two-account dry run (synthetic)

**Files:**
- Create: `app/tests/Api.Integration/*`
- Modify: `docs/mvp/requirements-traceability.md`

- [x] **Step 1: Write failing integration tests** for full slice with two members/admin roles using synthetic fixtures only.
- [x] **Step 2: Run to verify failure.**
- [x] **Step 3: Implement minimal wiring fixes only.**
- [x] **Step 4: Run integration suite; record evidence in traceability.**
- [ ] **Step 5: Commit** `test(api): cover two-account vertical slice`

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-12-19-buildwise-mvp-vertical-slice.md`. Please review it.

Execution method (default for this repo state): **Native** - implement in-session, then run tests and one review pass; subagent-driven is optional once contracts are locked. This plan has cross-cutting auth/contract risks, so lock Task 1 decisions before Task 5/6.
