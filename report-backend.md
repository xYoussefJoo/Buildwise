# Buildwise backend report | Round 2 | 2026-12-26

**Done** for tasks 9–12 and backend vertical slice 3–6. Local synthetic scope only.

## Changes and decisions

- GET /api/v1/attempts/{id}/result checks ownership before reading counts. Missing credentials return 401, another member gets 403, missing attempts return 404 and unavailable results return 409. Successful results have review_pending status, three counts, humanReviewPending true and null qualitativeScores and explanationScores. Submit keeps its existing attempt response.
- The only configured scoring fixture is sample v1 DailyDiff. Unknown pins fail closed with 409 and stay editable. Scoring runs on submit. One immutable submission per attempt makes same-key retries and later keys replay the same persisted submission. A single conditional update stores the key digest, timestamps, findings and score together. Append-only finding count and draft state prevent stale overwrites.
- Reflection writes return only attemptId and savedAt. The stored reflection and existing auth session are explicitly outside the learner DTO scan. The guard checks source patterns, logs and fixture fields. Serialization and HTTP checks complement this pattern-based check.
- SQLite migrates at startup. BUILDWISE_DB_PATH overrides the default LocalApplicationData/Buildwise/slice.db. The initial migration uses explicit SQL and no generated model snapshot. Keep this local file private since it contains learner input. Sessions and address lookups use digests. Unconsumed links remain in process memory.
- The app build uses the local user package cache only with NuGet audit disabled for offline work. The resolved assets contain Microsoft.EntityFrameworkCore.Sqlite/10.0.16. No package network access required.

## Files changed

- app/Directory.Build.props, app/src/Api/Program.cs, app/src/Domain/Domain.cs
- app/src/Application/AttemptHandlers.cs and Results.cs
- app/src/Infrastructure/Buildwise.Infrastructure.csproj, Auth/InMemoryAuthService.cs, InMemoryAttemptRepository.cs, SyntheticExpectedFindings.cs
- app/src/Infrastructure/Persistence/BuildwiseDb.cs, MemberStores.cs and SqliteAttemptRepository.cs
- app/tests/Api.Integration/Program.cs, app/tests/Application/Program.cs and Projection.cs, app/tests/Infrastructure/Program.cs and MemberTests.cs
- tools/mvp-contract/check-learner-projection.ps1 and check-learner-projection.test.ps1
- Team and repository backend plan and report copies, append-only team decision log.

## Red evidence

Excerpts from dotnet run --project app/tests/<suite> --no-restore and the PowerShell negative controls before implementation.

~~~text
Application/Program.cs(40,13): error CS0246: The type or namespace name 'ResultDto' could not be found
Infrastructure/Program.cs(3,17): error CS0234: The type or namespace name 'EntityFrameworkCore' does not exist in the namespace 'Microsoft'
Infrastructure/Program.cs(16,37): error CS1503: Argument 1: cannot convert from 'Buildwise.Infrastructure.InMemoryAttemptRepository' to 'Buildwise.Application.IAttemptStore'
GET /api/v1/attempts/80a42ee2-07f1-496c-8166-ac82f35e1203/result expected 409, got 404
Privacy guard accepted a forbidden field
~~~

The static guard initially missed an escaped JSON field. Decoding Unicode escapes before checking fixed that case. Parallel compiler processes briefly locked build outputs. The final gate ran sequentially.

## Final command evidence

~~~text
dotnet build app/src/Api/Buildwise.Api.csproj --nologo
Build succeeded.
    0 Warning(s)
    0 Error(s)

dotnet run --project <each app/tests/**/*.csproj> --no-restore
PASS API HTTP two-member placement, 401/403/404/409, result and reflection privacy, deterministic scoring, SQLite restart, submit and logout replay
Buildwise.Application.Tests.csproj
PASS learner DTO serialization allowlists
PASS application ownership, draft, and idempotent submit
Buildwise.Auth.Tests.csproj
PASS auth link is safe and single-use
PASS trimmed email maps to a stable opaque member ID
PASS issued sessions resolve independently, expire at eight hours and support revocation
Buildwise.Identity.Tests.csproj
PASS owned reflection saved, foreign and missing attempts rejected without writes
Buildwise.Domain.Tests.csproj
PASS attempt pins content and starts draft
PASS submit is one-way and duplicate submit is idempotent
PASS draft accepts ordered findings and rejects duplicates
Buildwise.Infrastructure.Tests.csproj
PASS repository stores and retrieves attempts by opaque ID
PASS memory batch rollback, result storage and unknown version rejection
PASS SQLite member identity, sessions, reflection isolation and placement exposure survive reopen
PASS fresh SQLite migration, stale draft rejection, result replay and ownership
Buildwise.PlacementScoring.Tests.csproj
PASS fresh A/B assignment and deterministic one-to-one scoring

node --test tools/mvp-contract/contracts.test.mjs
tests 3
pass 3
fail 0

powershell -File tools/mvp-contract/check-learner-projection.ps1
PASS learner projection guard (7 DTOs, log calls and fixtures)
powershell -File tools/mvp-contract/check-learner-projection.test.ps1
PASS static learner guard positive and negative controls
git diff --check
exit 0
~~~

Git emitted line-ending conversion warnings on backend Markdown copies. The baseline app and tools are untracked, so an additional Select-String trailing whitespace scan covered all 19 changed implementation and test files and returned 0 matches.

## Review and deviations

Standards and spec review prompted typed nullable score arrays and in-memory adapter coverage for atomic draft batches. Security review covered owner checks, replay, credential storage, projection boundaries and synthetic fixtures. Applied local Superpowers TDD, debugging and verification, code-review, .NET, API and migration guidance. The installed Claude Security plugin lacks claude-security:security-review. Used local ECC security-review guidance and manual review. No Claude scan ran.

Round 2 supersedes broader plan steps for admin roles, shared traceability edits and commits. Founder decisions remain BLOCKED with the founder. No protected documents, real keys, shared contract files or frontend work changed. No staging, commit or push.

## BW-001 | 2026-12-27 | Contract complete, application pending

Founder approval covers the sample v1 workspace contract and Codex ownership. Updated plan-backend.md, docs/mvp/api-contracts.md, tools/mvp-contract/workspace.test.mjs and report-backend.md. Appended shared team plan, decision and report records.

- Red before documenting the reads. node --test tools/mvp-contract/workspace.test.mjs returned 3 tests, 0 pass, 3 fail.
- Green. node --test --test-name-pattern="BW-001|content and discovery|no owned drafts|all documented API routes|learner projection contract" tools/mvp-contract/contracts.test.mjs tools/mvp-contract/workspace.test.mjs returned 5 tests, 5 pass, 0 fail.
- git diff --check exited 0 with line-ending warnings. Checks cover contract text and synthetic JSON shapes only. No private inputs, runtime tests or migrations.
- Proposed 20-item owner-bound cursor pages and 409 content_unavailable for unresolved existing pins. Preserve the submit error and replay semantics. At implementation, seed the legacy unsupported version directly in app/tests/Infrastructure/Program.cs so create validation cannot invalidate the submit test. Adapt unit fixture pins independently. Test restart before submission as well as after.
- No application changes. Remaining Phase 1A approvals are separate. No real exercise clearance, frontend authorization or rollout inferred.

## BW-001 backend implementation | 2026-12-27 | Done locally

Authorized follow-up to the contract. Two workers handled content validation and repository queries. Codex integrated routes, cursor protection, HTTP tests and verification. Only sample v1 DailyDiff can start. Ownership precedes content lookup. Submitted attempts leave discovery but retain pinned content and replay. SQLite rows survive restart. Process-local owner-bound cursors expire on restart, so resume discovery from page one.

Files under app/src: Api/{Program,DraftDiscovery}.cs, Application/{Contracts,DraftQueries,GetAttemptContentHandler}.cs, Infrastructure/{SyntheticLearnerContent,InMemoryAttemptRepository,Persistence/SqliteAttemptRepository}.cs. Tests under app/tests/{Api.Integration,Application,Application/Identity,Infrastructure}/Program.cs. Updated docs/mvp/api-contracts.md, plan-backend.md, report-backend.md and team records.

Red from dotnet run --project app/tests/Api.Integration --no-restore before implementation: GET /api/v1/attempts/{id}/content expected 200, got 404.
Green from dotnet build app/src/Api --no-restore --nologo: Build succeeded. 0 Warning(s), 0 Error(s).
Sequential dotnet run --project app/tests/<suite> --no-restore exited 0 for Api.Integration, Infrastructure, Application, Application/Identity, Application/Auth, PlacementScoring and Domain. Selected output:

    PASS owner-only content and draft discovery, pin validation, SQLite draft recovery
    PASS owner-bound pagination across 21 drafts and invalid cursor rejection
    PASS API HTTP two-member placement, 401/403/404/409, result and reflection privacy, deterministic scoring, SQLite restart, submit and logout replay
    PASS SqliteAttemptRepository owner draft isolation, precision, tie order and paging after submit
    PASS creation rejects unsupported pins before insert and content checks ownership before lookup

Public Node selection above passed 5/5. PASS learner projection guard (9 DTOs, log calls and fixtures). PASS static learner guard positive and negative controls. git diff --check exited 0 with line-ending warnings.

Legacy unavailable pins tested at handler level via seeded attempts. No new schema, private materials, real learner data, UI changes, commits or deployment. Migrations ran on temporary test databases only. Pilot gates remain independent.

## BW-002 through BW-007 | 2026-12-27 | Local synthetic backend complete

These are working IDs derived from the first learning loop. Three workers handled lesson/scoring, onboarding/progress and placement. Codex integrated the API, revisions and migration, reflection gate, tests and contract handoff. The original BW-001 changes remain in the tree.

- BW-002: Api/LearningEndpoints.cs, Infrastructure/SyntheticLearnerContent.cs. Authenticated catalog, four-step module and four synthetic pagination variants linked to the review API.
- BW-003: Application/{Scoring/DeterministicFindingScorer,AttemptHandlers,Contracts,Results}, Domain/Domain, Infrastructure/{SyntheticExpectedFindings,InMemoryAttemptRepository,Persistence/BuildwiseDb,Persistence/SqliteAttemptRepository}. Maximum overlap matching, distinct distractors, pinned input checks, replacement with revision and ordinal migration.
- BW-004: Application/Reflections/Reflection, Api/ProgressEndpoints, Infrastructure/Persistence/Progress. Reject reflection on drafts. Owner history, separate placement, next action and first-attempt totals.
- BW-005: Api/OnboardingEndpoints, Application/Onboarding, Infrastructure/{Auth/InMemoryAuthService,Persistence/SqliteOnboarding}. Default deny, three requests per invited address per 15 minutes per process, persisted preferences and consent events.
- BW-006: Api/PlacementEndpoints, Application/Placement/PlacementAssignment, Infrastructure/Persistence/{MemberStores,PlacementMigration,PlacementWorkspace}. Owner resume, synthetic unseen A/B, immutable submission, provisional 28-day interval and pending design review.
- BW-007: Api/Program.cs, app/tests/{Api.Integration,Application,Application/Auth,Application/Identity,Infrastructure,PlacementScoring}, docs/mvp/api-contracts.md and backend plan/report. See local API handoff for exact request sequence.

Red evidence: Expected ResultUnavailableException on premature reflection. CS1501 No overload for method Handle takes 5 arguments. Scorer Expected 0, got 1. Missing pagination-ts-junior. PlacementWorkspace and InvitePolicy CS0246. Documentation prefix guard caught shortened routes, now corrected.

Green: dotnet build app/src/Api --no-restore --nologo succeeded, 0 warnings and 0 errors. Sequential dotnet run --project app/tests/<suite> --no-restore passed Api.Integration, Infrastructure, Application, Application/Identity, Application/Auth, PlacementScoring and Domain. Infrastructure rerun passed with the additional upgrade case. Selected output:

    PASS invite, profile, placement resume, pending result, four lesson variants, draft revisions, reflection and progress
    PASS owner-bound pagination across 21 drafts and invalid cursor rejection
    PASS API HTTP two-member placement, 401/403/404/409, result and reflection privacy, deterministic scoring, SQLite restart, submit and logout replay
    PASS BW-001 SQLite upgrade preserves draft order and excludes retries from progress
    PASS placement ownership, draft recovery, pending review, immutable replay, 28-day retest and exhaustion
    PASS maximum overlap matching, alternative categories, distinct distractors and unlisted findings
    PASS SQLite onboarding, preference validation, consent history, AI disabled and owner isolation
    PASS learner projection guard (17 DTOs, log calls and fixtures)
    PASS static learner guard positive and negative controls

Public Node selection above passed 5/5. git diff --check exit 0. Private-source test excluded. No deployment, commits or production database run. Tests migrated isolated temporary SQLite files. Normal API startup migrates its configured database.

Boundaries: synthetic invites require BUILDWISE_TEST_INVITES and the existing temporary link sink. Placement timing and content IDs remain provisional. Practice is directly available to signed-in members. Legacy append/submit without revision lacks stale-client detection. Human scores stay pending. UI implementation, device/keyboard testing, reviewer administration, live delivery and beta authorization remain outside this backend scope.

## BW-008 to BW-013 verification addendum | 2026-12-28

Frontend implementation under app/src/Web is present with Next.js routes for sign-in, onboarding, placement, lessons, workspace, results, progress, mistakes, and admin. Report-frontend.md records page/frame and browser evidence. Coordinator checks rerun: npm run typecheck passed, npm run lint passed, npm run build passed and generated all 20 routes. API HTTP suite passed through role authorization, grading and publication state. App/src/Web remains local until coordinated commit.

## BW-008 to BW-013 backend completion | 2026-12-28

Verified against the committed Next.js client. The complete API integration passed. It covers two learners, reviewer/admin roles, placement persistence and recommendation, exercise variants, optimistic draft revisions, feedback privacy and publication transitions. All seven test suites passed: Api.Integration, Infrastructure (including publication, review, analytics and upgrade checks), Application, Application/Identity, Application/Auth, PlacementScoring and Domain. API build: 0 warnings, 0 errors. Static learner projection guard passed for 21 DTOs. Positive and negative privacy controls passed. Five selected public Node contract tests passed. Frontend npm typecheck and lint passed.

Local end-to-end smoke test: API /health returned 200, frontend pages /, /sign-in, /curriculum, /onboarding, /placement, /app, /app/roadmap, /app/progress, /app/mistakes and /admin returned 200, and /api/v1/health proxy returned 200. App uses a temporary SQLite database and synthetic invitation allowlist.

The API validation under this section consists of local synthetic fixtures. Role membership comes from BUILDWISE_TEST_* environment variables. Reviewer assignment is deterministic from the configured test roster. Content publication applies to synthetic instances only. These values are not evidence of founder-approved real content, real reviewer roster, privacy retention, production hosting or beta readiness.

# Backend implementation report: BW-014–018

Date: 2026-12-28
Status: **Implemented and verified locally; not committed or pushed.**

## Summary

- BW-014 now requires a non-null draft revision for draft updates and submissions. Ownership is resolved before revision validation, so foreign attempts remain forbidden. Missing revision is a 400 even for an already submitted owned attempt; a stale supplied revision is 409. Successful submission is immutable and replayable.
- BW-016 serves the synthetic Clean Code v1 module, returns four track/level-pinned challenge variants, and stores lesson completion by member, module slug, and version in SQLite. Unknown module versions and lesson IDs fail safely.
- BW-017 now renders the ten-step module, language examples, check feedback, and final challenge; its URL tracks the selected lesson and completion calls the versioned progress API. The browser journey exposed and fixed a payload-shape mismatch (`moduleSlug` vs `slug`, scalar vs array `estimatedMinutes`, and absent legacy `steps`).
- BW-018 adds ten ordered lessons with TypeScript and C# examples and a 15–20 minute capstone with Junior/Mid variants. Scoring keys remain server-side.
- BW-015 has an isolated browser runner and a passing synthetic learner journey covering onboarding, placement draft recovery, course completion persistence, capstone review, stale two-tab edits, reflection, retry progress, responsive layouts, keyboard interaction, and a second member’s access denial.

## Files changed

- **API and application:** `app/src/Api/LearningEndpoints.cs`, `app/src/Api/Program.cs`, `app/src/Application/AttemptHandlers.cs`, `app/src/Application/Contracts.cs`.
- **Infrastructure and persistence:** `app/src/Infrastructure/EmbeddedPublishedModuleProvider.cs`, `app/src/Infrastructure/Persistence/ModuleProgress.cs`, `app/src/Infrastructure/Persistence/BuildwiseDb.cs`, `app/src/Infrastructure/Persistence/SyntheticPublications.cs`, `app/src/Infrastructure/SyntheticLearnerContent.cs`, `app/src/Infrastructure/SyntheticExpectedFindings.cs`, and the infrastructure project file.
- **Tests:** API integration, Application, Identity, Infrastructure, Publishing, and Review test programs; new `tools/mvp-contract/clean-code.test.mjs`.
- **Web:** Clean Code module route, API client/types, and course styles.
- **Content and contracts:** `docs/mvp/clean-code/module.json`, `docs/mvp/api-contracts.md`, `plan-backend.md`.
- **Browser QA:** `tools/browser-qa/README.md`, `flow.template.js`, `run-bw15.ps1`.

## Verification evidence

- `dotnet build app/src/Api --no-restore --nologo` — passed, 0 warnings and 0 errors.
- Serial `dotnet run --project app/tests/<suite> --no-restore` for `Api.Integration`, `Infrastructure`, `Application`, `Application/Identity`, `Application/Auth`, `PlacementScoring`, and `Domain` — all passed. Output includes revision/ownership/replay coverage, SQLite progress persistence, four challenge pins, and the submitted-attempt missing-revision case.
- `node --test tools/mvp-contract/clean-code.test.mjs tools/mvp-contract/contracts.test.mjs tools/exercise-spec/*.test.mjs tools/scoring-eval/*.test.mjs` — 14 passed, 0 failed.
- `powershell -NoProfile -File tools/mvp-contract/check-learner-projection.test.ps1` — passed, including positive and negative controls.
- In `app/src/Web`: `npm run typecheck`, `npm run lint`, and `npm run build` — all passed.
- `powershell -NoProfile -File tools/browser-qa/run-bw15.ps1` — passed. The runner used isolated ports 3188/5188, a fresh temporary SQLite database, and synthetic accounts. Result: first attempt `77ab1bc0-3d25-477f-8553-6aa279b83b98`, retry `c5d4e5f3-4d84-49b2-b1be-e6e783237f0d`, foreign-member response 403. Screenshots and sanitized logs: `C:\Users\Youssef Gamal\AppData\Local\Temp\buildwise-bw15-b356c931b48a4b0683c74ea7d22e9c1e`.
- `git diff --check` — passed.

## Review and deviations

- A fresh read-only review found a missing-revision ordering mismatch and stale lesson copy. Both were corrected and covered by the regression run. The reviewer found no concrete cross-member/privacy leak.
- Owner isolation returns 403 in the running API; the browser check asserts that status and verifies the other member cannot read the attempt.
- The implemented Clean Code publication is v1. Unknown versions are rejected; the repository contains no v2 publication to exercise a future-version migration in this scope.
- The QA runner’s initial checks exposed rendering and timing defects. These were fixed before the green browser run. Browser session files are removed by runner cleanup; screenshots remain in the reported temp directory.
- Shared workspace instructions were followed. The local skills inventory was consulted; TDD and browser QA guidance were applied. No unlisted skill, external service, live account, or protected content was used.
- No commit, push, deployment, or external publication was performed.

## BW-019–021 repair | 2026-12-28

Status: **Implemented and verified locally. Not committed, pushed, deployed, or opened to learners.** Scope followed `Buildwise-Repair-Prompt.md`; no SOLID curriculum or real learner data was added.

### Result and files

- **BW-019:** Signed-in Dashboard → Roadmap → Code Review → Clean Code works through visible controls. The catalog lists both published modules in stable order. Direct links and the legacy review payload remain supported. Loading, empty, error, and retry states are present.
- **BW-020:** The provider validates a registry keyed by slug/version, picks the latest published version for current reads, supports exact historical published reads, and rejects duplicate, malformed, unpublished, and unknown entries. Server-side expected findings resolve from the exact module version.
- **BW-021:** Lesson progress is member-, slug-, and version-scoped, idempotent, and survives SQLite reopen. Resume continues at the next unfinished lesson; a matching owned unfinished challenge draft takes priority. Progress responses use `no-store`.
- Changed backend/API: `app/src/Api/LearningEndpoints.cs`, `app/src/Application/Contracts.cs`, `app/src/Infrastructure/EmbeddedPublishedModuleProvider.cs`, `app/src/Infrastructure/SyntheticExpectedFindings.cs`, `app/src/Infrastructure/SyntheticLearnerContent.cs`.
- Changed Web: Dashboard, roadmap, pillar, and module routes under `app/src/Web/src/app/app/`; `globals.css`, `layout.tsx`, new `favicon.ico`, and `src/lib/types.ts`.
- Tests/tooling/contracts: `app/tests/Api.Integration/Program.cs`, `app/tests/Infrastructure/Program.cs`, new `PublishedModuleTests.cs`, `tools/browser-qa/{flow.template.js,run-bw15.ps1,README.md}`, new `tools/browser-qa/measure-local.ps1`, `tools/mvp-contract/contracts.test.mjs`, `docs/mvp/api-contracts.md`, this report, `plan-backend.md`, and append-only `decisions.md`.

### Verification

- `dotnet build app/src/Api --no-restore --nologo`: passed, 0 warnings/errors. All seven required suites passed sequentially: Api.Integration, Infrastructure, Application, Application/Identity, Application/Auth, PlacementScoring, Domain. Output included registry duplicate/publication/history checks; version/member progress isolation and SQLite reopen; catalog compatibility; idempotency; and owner denial.
- Learner projection guard passed for 22 DTOs, log calls, and fixtures. Positive/negative controls passed. Clean Code Node tests: 2/2. Selected public contract tests: 5/5.
- Web `typecheck`, `lint`, and production `build` passed. Next includes `/favicon.ico`. `git diff --check` passed with only LF-to-CRLF normalization warnings.
- Final `powershell -NoProfile -File tools/browser-qa/run-bw15.ps1 -Production`: passed using ports 5188/3188, fresh temporary SQLite, and two synthetic accounts. First attempt `65bf0fd7-0627-4f10-b146-a2f52e1b7df7`, retry `98ee2c25-3ef1-41c7-841b-e1873ba2e1fd`, cross-member read 403, zero browser errors. It exercised visible and keyboard-only discovery with visible focus indicators, ten lessons, lesson reload/resume, draft resume, direct deep link, stale-tab conflict/reload, desktop 1440×900 and mobile 390×844. Layout shift was 0. Artifacts: `C:\Users\Youssef Gamal\AppData\Local\Temp\buildwise-bw15-5778ae80701c4c45a07107a1709e50c6`.

### Performance and health

Baseline was built from `76e0d53` in Windows 10.0.19045 / PowerShell 5.1.19041.6456 with Release API, production Next, synthetic auth, and a fresh temporary DB. Dashboard discovery was **blocked before repair** at Code Review, so no speedup is calculated; the baseline direct route reached lesson one in 196 ms.

| Measurement | Baseline | Final production run |
| --- | ---: | ---: |
| Catalog cold | 16.8 ms / 271 B | 28.96 ms / 393 B |
| Catalog warm, 5-sample median | 12.7 ms / 271 B | 10.2 ms / 393 B |
| Module cold | 18.4 ms / 14,281 B | 16.87 ms / 14,281 B |
| Module warm, 5-sample median | 9.7 ms / 14,281 B | 11.4 ms / 14,281 B |
| Dashboard → first lesson | blocked | 453 ms |
| Direct route → first lesson | 196 ms | 342 ms |

A prior successful post-repair runs measured warm medians of 13.5/11.9 ms and 17.7/15.9 ms (catalog/module), while the final run measured 10.2/11.4 ms. These local samples vary; the final run is 2.5 ms faster for catalog and 1.7 ms slower for module than the single baseline median. Treat them as lab observations, not capacity evidence. Module bytes are unchanged; catalog grew 122 B to list the second module and version. The final journey saw 19 responses totaling 43,773 B. Duplicate paths: `/icon.svg` (3), `/api/v1/me` (3), `/api/v1/catalog` (2), `/app/roadmap/code-review` (2), `/app/modules/clean-code` (2).

Health: **OK** — other-member access denied, member/version progress isolation, `no-store`, server-side scoring findings, unknown/unpublished versions unavailable, responsive viewport, keyboard-only route discovery with visible focus, zero browser errors. **CHECK** — full WCAG/axe review and production capacity, backup, and monitoring are unmeasured. **FIX** — none remaining from this repair.

### Review, skills, and gates

Three actual subagents owned .NET/backend, Web, and QA/performance; a fresh read-only review found no concrete correctness, privacy, or regression defect. Its keyboard discovery gap was closed with a production rerun that traverses Dashboard → Roadmap → Code Review → Clean Code by Tab/Enter and asserts a visible focus outline. Full WCAG/axe and runtime publication checks remain unverified. Local `tdd`, `browser-qa`, and `api-design` skill guidance was applied. Claude-specific `performance-security-health`, `performance-peak`, `web-design-guidelines`, and `design-taste-frontend` are unavailable as installed Codex skills, so manual evidence is reported without claiming those scans. `playwright-cli` was an available executable and was used; no skills/plugins were installed.

Private-beta gates against the handoff's six milestones remain:

1. **Requirements/design:** the overall approval and 18-view gate are separate; no additional founder sign-off or content clearance was created here.
2. **Foundation:** local EF/SQLite and auth exist, but production email/auth delivery, hosting, backup, monitoring, and operations are unverified.
3. **First vertical slice:** this repair closes the catalog/lesson discovery gap; cleared DD content, reviewer approval, and release approval are still outstanding.
4. **Expand learning:** scenario/incident, agentic rubric workflow, disputes, and additional cleared modules were not implemented.
5. **Improvement/hardening:** no full WCAG/security audit, backup/restore test, operational monitoring/capacity test, or full keyboard discovery review was performed.
6. **Private beta:** no founder-approved release, verified senior content, beta dry run, limited invite plan, activation baseline, or four-week retest was completed.

Shared `C:\Users\Youssef Gamal\.team` files were read but left untouched because the writable workspace is `N:\dev-workshop`. Work remains local and uncommitted per the prompt.

## Signup and course-first local implementation | 2026-12-28

### Result

Implemented local email/password signup and login, member-safe cookie sessions, new-account email reservation against legacy/staff identities, published catalog access, and a signup-to-Courses experience. Account setup does not require placement, preferences, or consent. Challenge-specific preferences remain optional and inline. Legacy link routes are fixture-only. Both public and authenticated API behavior are documented in `docs/mvp/api-contracts.md`.

### Files changed

- API/application/persistence: auth endpoints and origin guard; session resolver and fixture link sender; password-account service; additive SQLite credential migration and member store; API registration and course catalog handling.
- Web: signup/login forms and pages, safe return-path logic, auth API client, member gate, course/dashboard/roadmap/module and onboarding flows, proxy origin forwarding, styles and types.
- Tests/contracts/docs: API integration and infrastructure coverage, `docs/mvp/api-contracts.md`, `tools/mvp-contract/contracts.test.mjs`, browser runner/flow/README, root `plan-backend.md`, and append-only `decisions.md`.

### Evidence

- Red evidence before API implementation: `signup expected 201, got 404`.
- Debug and Release API builds passed with 0 warnings/errors.
- Sequential .NET suites Api.Integration, Infrastructure, Application, Application/Identity, Application/Auth, PlacementScoring and Domain all passed. Integration covers concurrent duplicate signup, safe cookies/no-store, generic failures, staff identity reservation, session rotation/logout, fixture-only links, rate limiting, and login after API restart with the same temporary SQLite database. Infrastructure verifies migration preservation and prevention of legacy identity takeover.
- Web owner handoff: `npm run typecheck` and `npm run lint` passed. Coordinator production `npm run build` passed and emitted `/sign-up`, `/sign-in`, `/app/roadmap`, and module routes. The final frontend handoff added a BFCache `/me` recheck and reported typecheck/lint green; coordinator reran the checks after that handoff.
- `node --test tools/mvp-contract/contracts.test.mjs`: 8/8 passed. `node --test tools/mvp-contract/clean-code.test.mjs`: 2/2 passed. `check-learner-projection.test.ps1`: passed positive and negative controls. `git diff --check`: passed; Git emitted only expected LF-to-CRLF normalization warnings.
- Independent read-only review found no local auth privacy or learner-flow defect. It flagged a production proxy concern: limits keyed by API `RemoteIpAddress` may put all learners behind one proxy in the same 10/minute bucket. Trusted proxy/client identity configuration is a rollout gate.

### Browser gate and deviation

The requested fresh production browser journey did not run to completion. The first invocation failed when Playwright could not create its daemon log under the user profile (`EPERM`). The permission-approved retry refused to start because port 3188 was already occupied. The runner's `finally` block stops all listeners on 3188 and 5188, including listeners it did not create. An additional run was rejected by automatic review because that action could terminate an unrelated service. I did not retry or intentionally stop another process. The earlier permission-approved invocation may have applied its broad cleanup to the pre-existing port listener; its owner was not identifiable from the available process inventory. Screenshots, responsive checks, keyboard journey and full browser acceptance are therefore not claimed for this change.

### Scope and remaining checks

No commit, push, deployment, real learners, email service, external account verification, or recovery service was used. Password recovery and email proof are not implemented; the interface states this plainly. Production HTTPS/cookie and reverse-proxy configuration, full WCAG/axe, production capacity, backup, and monitoring remain unverified. Start the local demo only after the occupied-port owner has been identified; use `/sign-up` then `/app/roadmap`.

### 2026-12-28 Developer Academy API readiness
Verification complete for the existing API. Antigravity owns Web. No implementation or contract changes. The sandbox blocked localhost (10013). The authorized local retry of `dotnet run --project app/tests/Api.Integration -c Release --no-restore` exited 0 with eight PASS lines including
- PASS owner-only content and draft discovery, pin validation, SQLite draft recovery
- PASS API HTTP two-member placement, 401/403/404/409, result and reflection privacy, deterministic scoring, SQLite restart, submit and logout replay

Synthetic accounts and temporary SQLite only. Browser acceptance of the rebuilt frontend remains outstanding.

### Academy handoff verification 2026-12-28
Status: learner integration passed. Verified the current Web source in a separate temporary production build against Release .NET and fresh SQLite. No Web or backend source changes. QA changes are in tools/browser-qa/flow.template.js and run-bw15.ps1. The previous tests accepted 204 without a profile and did not require Playwright's success result. Added exact profile checks, keyboard pane switching, search, Home, theme and responsive captures. The first staging copy omitted SQLite DLLs. Restored those dependencies and corrected the runner to parse compact JSON before rerunning.

- npm typecheck, lint and build each exited 0. Clean Code 2/2 and selected contract tests 10/10. PASS learner projection guard (22 DTOs, log calls and fixtures). PASS static learner guard positive and negative controls. git diff --check exited 0.
- BW-015 PASS (production) [API=5189 Web=3189], exit 0. Playwright passed true, browserErrors [], ownerIsolationStatus 403. Signup to courses 1496 ms, course to lesson 210 ms, direct lesson 215 ms, one local run.
- Verified course switch and resume, ten lessons, logout and login, preferences, draft recovery, stale 409 with local text still present, reload of newer draft, confirmed submission and replay, pending feedback, reflection, retry and progress. Checked overflow at 390/768/800/801/1024/1440 for signup, Explore, Home, review, feedback and progress.
- Screenshots in %TEMP%/buildwise-bw15-4144eeb2102e415c9101f36943c2756a. No deployment, commit or changes to existing services.
- Open UI risk for Antigravity: Reload Latest Draft replaces local findings after a 409 without a recovery copy. Test verifies preservation before explicit reload only. Authorized staff browser flow, complete visual parity, zoom and assistive technology were not tested. Prior API suite verified staff roles.
