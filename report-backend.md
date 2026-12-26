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
