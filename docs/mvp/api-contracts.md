# Phase 1A API and domain contract gate

Status: draft under gate review; founder direction approved, contract acceptance pending
Date: 2026-12-17
Scope: private invite-only pilot, TypeScript/.NET active tracks, Junior/Mid levels, Go decision content only

This document locks the cross-workstream contract before application code. It uses synthetic identifiers only. It does not authorize production deployment, public launch, payment integration, live AI scoring, arbitrary code execution, GitHub writes, or cohort placement reuse.

## Contract conventions

- API prefix: `/api/v1`.
- JSON uses camelCase; timestamps are UTC ISO-8601 strings.
- IDs are opaque UUIDs or stable slugs. Never expose database keys, private source refs, answer-key IDs, member email, or internal filesystem paths in learner DTOs.
- Errors use RFC 9457-style problem details: `type`, `title`, `status`, `code`, `detail` (safe), and `traceId`.
- List endpoints use `items`, `nextCursor`, and `hasMore`; server-side authorization is enforced for every direct request.
- Mutating commands accept an `Idempotency-Key`. A key is scoped to actor plus route and stores the original response for replay. A reused key with a different request body returns `409 idempotency_conflict`.
- Attempts pin `contentVersionId` and rubric version at creation. Published content is immutable; a new version is required for edits.

## Roles and permissions

| Role | Allowed actions | Explicit limits |
|---|---|---|
| `member` | Own profile/consents, own placement and attempts, own drafts/results/reflections/disputes | Cannot read another member, keys, reviewer notes, admin routes, or unpublished content |
| `reviewer` | Assigned review queue, human scores, actionable feedback, dispute recommendations | Only assigned attempts; cannot publish content, invite users, alter roles, or see unrelated member data |
| `admin` | Content import/validation, review assignment, publish/unpublish, invites, aggregate analytics, dispute resolution | No private answer material in learner responses; all sensitive actions audited |
| `founder` | All admin actions plus pilot policy, reviewer ownership, retention/export decisions, and launch controls | Still cannot bypass private/public boundary or expose cohort P1/P2 |

Role changes are founder/admin-only, audited, and never accepted from member DTOs. Ownership checks use the authenticated actor and resource owner, not client-supplied role fields.

## Core state machines

### ContentVersion

`draft -> review -> approved -> published -> unpublished -> retired`

- Only an approved version can be published.
- `published` is immutable and available only when visibility and track/level filters allow it.
- `unpublished` versions cannot start new attempts; existing attempts remain pinned.
- Import rejects missing schema/version, source refs, files, bug metadata, or private/public projection.

### Attempt

`draft -> submitted -> scoring_pending -> review_pending -> scored`

Alternative terminal paths: `submitted -> invalid`, `review_pending -> disputed`, `disputed -> scored` or `disputed -> void`.

- `draft` is owner-editable until submit.
- `submitted` is immutable learner input. A repeated submit with the same idempotency key returns the original result.
- Deterministic catch/miss matching runs without AI. Human review is required for qualitative scores and any configured explanation review.
- A retry creates a new attempt with `attemptOrdinal`; it never rewrites baseline or retest evidence.

### ScoreRevision

`provisional -> final -> superseded`

- Every revision records `rubricVersion`, `algorithmVersion`, reviewer/actor, reason, and timestamp.
- Only one `final` revision is current. Regrading creates a new revision and preserves the prior audit record.
- A member sees provisional/pending status but not private keys or reviewer-only notes.

### Dispute

`open -> under_review -> accepted | rejected -> resolved`

- Accepted disputes create a new score revision; they do not silently edit history.
- Dispute ownership is assigned to a reviewer who did not author the disputed score where possible.

### Placement recommendation

`unassessed -> pending_design_review -> junior | mid`

`member_override` is recorded as a separate member choice and does not erase the recommendation. Mid requires deterministic catch >=2/3 and human design >=6/10; before human design review, the UI shows `pending_design_review` and no recommendation. App placements are fresh A/B forms and never cohort P1/P2 or public DD-001.

### Consent

Consent is append-only by purpose and policy version. Required purposes include `contentReuse` and `claudeScoring`. `aiAllowed` on a content record means the content supports an AI-assisted workflow; it is never member consent. AI scoring remains disabled until the real S2 threshold is met and founder enables the feature flag.

## Learner-facing DTO allowlist

### `LearnerContentDto`

```json
{
  "stableId": "dd-002-ts",
  "version": 1,
  "type": "dailyDiff",
  "track": "ts",
  "level": "junior",
  "moduleSlug": "code-review",
  "title": "Synthetic CSV export",
  "brief": "Illustrative learner brief",
  "files": [{"path": "src/export.ts", "language": "typescript", "diff": "sanitized diff text"}],
  "estimatedMinutes": [20, 30],
  "status": "published"
}
```

Never include `bugs`, `why`, `fix`, `alsoAccept`, distractors, answer anchors, source repo/ref, private key version, reviewer notes, member data, or cohort placement IDs.

### `AttemptDto`

Includes `id`, `contentStableId`, `contentVersion`, `kind`, `status`, `startedAt`, `submittedAt`, `attemptOrdinal`, and owner-safe draft/submission fields. It never includes private key material or another member's data.

### `FindingDto`

Includes `findingId`, `file`, `fromLine`, `toLine`, `category`, and `explanation`. The server validates file/range/category against the pinned learner projection. Finding IDs are unique within an attempt; duplicate finding/bug matches cannot inflate scores.

### `ResultDto`

Includes `status`, `caughtCount`, `missedCount`, `falseAlarmCount`, `explanationScores` when authorized, qualitative rubric scores when final, actionable feedback, `scoreRevisionId`, and `disputeState`. Before final review it returns explicit pending fields and null scores rather than invented values. It never returns the full answer key.

### `ProgressDto`

Includes separate catch-rate and design-score series, denominator/sample size, retries excluded from baseline/retest comparisons, empty/pending states, and recommended next action. It does not combine incompatible scales into one engineering score.

## Endpoint contract map

| Method and path | Access | Contract intent |
|---|---|---|
| `POST /api/v1/auth/request-link` | public | Rate-limited invite/email request; safe response regardless of account existence |
| `POST /api/v1/auth/consume-link` | public | Single-use expiring token; secure session cookie; invalid/reused token is safe error |
| `POST /api/v1/auth/logout` | signed-in | Revokes current session |
| `GET /api/v1/me` | signed-in | Own role, track, level, consent summary, and status |
| `PATCH /api/v1/me/preferences` | member | Own goal/notification preferences; no role or score fields |
| `POST /api/v1/me/consents` | member | Append consent decision with purpose and policy version |
| `GET /api/v1/catalog` | public/member | Sanitized published pillars/modules/content only |
| `GET /api/v1/modules/{slug}` | public/member | Sanitized lesson and prerequisites; planned items are not executable |
| `GET /api/v1/exercises` | member | Filtered published exercises by active track/level/type |
| `POST /api/v1/placements/start` | member | Server selects unseen fresh A/B form, pins version, records exposure |
| `GET /api/v1/placements/{id}` | owner/reviewer/admin | Placement brief/status; no answers; reviewer sees assigned work only |
| `PUT /api/v1/placements/{id}/draft` | owner | Save placement findings and design response |
| `POST /api/v1/placements/{id}/submit` | owner | Freeze the placement response and return pending review |
| `GET /api/v1/placements/{id}/result` | owner | Read counts without answers or a provisional recommendation |
| `POST /api/v1/attempts` | member | Creates pinned attempt with idempotency and ownership |
| `GET /api/v1/attempts/{id}` | owner/assigned reviewer/admin | Owner-safe draft/submission; reviewer scope enforced |
| `GET /api/v1/attempts/{id}/content` | owner | BW-001 pinned learner content |
| `GET /api/v1/me/attempts?status=draft` | owner | BW-001 resumable draft summaries |
| `PUT /api/v1/attempts/{id}/draft` | owner | Validates draft fields and ranges; idempotent |
| `POST /api/v1/attempts/{id}/submit` | owner | One-way submission; deterministic scoring pipeline starts |
| `GET /api/v1/attempts/{id}/result` | owner/assigned reviewer/admin | Pending/final result according to reveal policy |
| `POST /api/v1/reflections` | owner | Saves missed category, why, and next action after feedback |
| `GET /api/v1/mistakes` | owner | Own categorized mistake history and next practice suggestions |
| `GET /api/v1/progress` | owner | Honest catch/design trends, denominators, retries and retest exposure |
| `POST /api/v1/disputes` | owner | Opens a dispute for an attempt/finding/score revision |
| `POST /api/v1/admin/import` | admin/founder | Server-side import from authorized private converter output; validates before draft creation |
| `GET /api/v1/admin/content` | admin/founder | Draft/review/approved/published inventory and validation errors |
| `POST /api/v1/admin/content/{id}/approve` | admin/founder | Records review checklist and approval audit |
| `POST /api/v1/admin/content/{id}/publish` | founder/admin policy | Publishes only approved version; no placement/answer-key exposure |
| `POST /api/v1/admin/content/{id}/unpublish` | admin/founder | Removes from new attempts while preserving pinned history |
| `GET /api/v1/admin/reviews` | reviewer/admin/founder | Assigned human-review queue only |
| `POST /api/v1/admin/reviews/{id}/score` | assigned reviewer/admin | Creates final or revised score with rubric and audit reason |
| `POST /api/v1/admin/disputes/{id}/resolve` | reviewer/admin/founder | Resolves dispute and creates score revision if accepted |
| `POST /api/v1/admin/invites` | founder/admin | Creates bounded invite with expiry and audit |
| `GET /api/v1/admin/analytics` | founder/admin | Aggregate activation, retention, improvement, disputes and review time; no unnecessary member export |

## BW-001 synthetic workspace

Founder approved the synthetic contract scope on 2026-12-27. Codex owns both reads, implemented for the local synthetic API. The local fixture represents a published item only within the demonstration. It conveys no publication approval.

### Open a review

For the synthetic slice, `POST /api/v1/attempts` accepts the original stable ID `sample` and the four BW-002 variants below, integer version 1 and the name `dailyDiff` (case-insensitive). Reject unknown combinations and numeric or composite kind names with `400 invalid_request` before inserting a row. Preserve the existing 201 AttemptDto and its kind spelling.

Use the returned attempt GUID for both `GET /api/v1/attempts/{id}` (saved findings and state) and `GET /api/v1/attempts/{id}/content` (200 LearnerContentDto). Check ownership before resolving the stored stable ID, version and kind. The content read works after submission too. Serve both workspace reads with `Cache-Control: no-store`. The examples below define the complete field allowlists, including nested records.

Content response

```json
{
  "stableId": "sample",
  "version": 1,
  "type": "dailyDiff",
  "track": "ts",
  "level": "junior",
  "moduleSlug": "sample",
  "title": "Synthetic review practice",
  "brief": "Review the proposed changes to a small basket calculator.",
  "files": [
    {"path": "a.ts", "language": "ts", "diff": "+export const subtotal = (unit: number, count: number) => unit + count;"},
    {"path": "b.ts", "language": "ts", "diff": "+export function total(amount: number, shipping: number) {\n+  return amount - shipping;\n+}"}
  ],
  "estimatedMinutes": [5],
  "status": "published"
}
```

### Resume a review

`GET /api/v1/me/attempts?status=draft` returns 200. Derive the owner from the session. Select only that owner's unsubmitted drafts before pagination. Omit finding text, identities and private metadata. Order by newest startedAt first, breaking ties by ascending canonical GUID string. Return up to 20 items. Use the opaque nextCursor as the optional cursor query parameter while hasMore is true. Bind the cursor to the actor and filter. A terminal page has a null cursor and hasMore false.

Draft response

```json
{
  "items": [{
    "id": "10000000-0000-4000-8000-000000000001",
    "contentStableId": "sample",
    "contentVersion": 1,
    "kind": "DailyDiff",
    "status": "draft",
    "startedAt": "2026-12-27T09:00:00Z"
  }],
  "nextCursor": null,
  "hasMore": false
}
```

Empty response

```json
{"items": [], "nextCursor": null, "hasMore": false}
```

The local API protects cursors with a process-local key. After a restart, discard any previous cursor and start discovery from page one. Saved drafts remain in SQLite. Fetch both reads by ID and recheck current status before enabling edits. If another tab submitted it, open the existing result. Never resend restored findings in append mode. Submission removes the draft from discovery and retains the existing replay behavior.

### Failure contract

Use the problem details envelope defined above. Resolve authentication first.

| Condition | Response |
|---|---|
| Missing, expired or revoked session | `401 unauthenticated` |
| Foreign attempt | `403 forbidden` |
| Unknown attempt GUID | `404 not_found` |
| Existing owned pin cannot be resolved | `409 content_unavailable` on content read. Preserve saved work without substitution. Existing submit retains `409 result_unavailable`. |
| Missing or unsupported status, invalid cursor or caller-supplied owner filter | `400 invalid_request` |

## BW-002 through BW-007 local API handoff

These working IDs describe the synthetic backend. Use this section for the running API where the broader proposed schemas below differ. All paths use `/api/v1`. Use same-origin session cookies. The learner APIs require authentication, including catalog and modules. The onboarding and placement sequence is a client flow. Direct practice remains available to authenticated synthetic accounts.

1. **Invite and sign in.** Configure `BUILDWISE_TEST_INVITES` with comma-separated synthetic addresses. Unset means deny all new link requests. Only eligible addresses receive a link via the temporary `BUILDWISE_TEST_LINK_SINK` file, at most three per address per 15 minutes per process. The sink holds only the latest token. The existing consume route sets the session cookie. Keep credentials out of client storage and logs.
2. **Onboard.** Read `GET /api/v1/me`. Send `PATCH /api/v1/me/preferences` with `{"track":"ts","level":"junior","goal":"Review code"}`. Record both `contentReuse` and `claudeScoring` using `POST /api/v1/me/consents` with `{"purpose":"contentReuse","policyVersion":"v1","granted":false}`. Both decisions can be false. Track and level plus both decisions yield `active`. AI scoring stays disabled.
3. **Place.** Send `POST /api/v1/placements/start` with track and level. Use the returned `placementId` for all placement operations. Repeating start resumes an unfinished assessment for that track. The owner can reload the workspace with `GET /api/v1/placements/{id}`. Send the complete `findings` array and `designResponse` to `PUT /api/v1/placements/{id}/draft`. Use the returned file path and category `correctness`. Submit with an empty POST to `POST /api/v1/placements/{id}/submit`. A design response is required. Read `GET /api/v1/placements/{id}/result`. A pending result has null design score and recommendation. Local fixtures balance unseen forms by exposure, randomize ties and return 422 before 28 days or after exhaustion. This timing is provisional.
4. **Learn.** Read `GET /api/v1/catalog`, then `GET /api/v1/modules/how-senior-engineers-review-code`. Render steps with their diagram text and prompts. Filter `GET /api/v1/exercises?type=dailyDiff&track=ts&level=junior` by the chosen track and level. The four local version 1 IDs follow `pagination-{ts|dotnet}-{junior|mid}`. They have no real publication clearance.
5. **Review.** Create an attempt using the returned stable ID and version. Read content and findings through BW-001. For full edits send `PUT /api/v1/attempts/{id}/draft` with `{"revision":0,"replace":true,"findings":[]}`, using the latest integer revision. Each save increments it. Without replace the API appends. Use inclusive 1-based diff lines and category bug, correctness, reliability, performance, security, maintainability or other. Keep the proposed regression test in the explanation. Submit with `{"idempotencyKey":"unique-per-submit","revision":1}`. Reload after 409 and reconcile local edits. Legacy append and submit calls without revision lack stale-client detection. A successful submission is immutable.
6. **Reflect.** Read `GET /api/v1/attempts/{id}/result` for caught, missed, falseAlarms and pending review. Unlisted observations do not count as distractors. Qualitative scores remain null. Send `POST /api/v1/reflections` with attemptId, missedCategory, why and nextAction after submission. Read the learner's self-reported categories and next actions via `GET /api/v1/mistakes`.
7. **Resume.** Read `GET /api/v1/progress` for nextAction, attempts, placements, reflectionCount and first-attempt aggregates. Catch rate is a fraction or null without evidence. Attempt ordinals are assigned at creation per owner, stable ID and version. Only submitted ordinal 1 contributes to sampleSize and catch rate. Retries remain visible in history. Placement scores stay separate.

The API integration suite runs this flow against temporary SQLite databases. Browser rendering, keyboard/mobile acceptance, final human grading and real invite rollout remain separate work.

## BW-014–018 Clean Code and revision contract

`PUT /api/v1/attempts/{id}/draft` and `POST /api/v1/attempts/{id}/submit` require an integer `revision`, including initial revision 0. Missing or null revision returns `400 invalid_request`. Resolve session and resource ownership first. A valid revision for a foreign attempt returns `403 forbidden`. A stale revision on an owned draft returns `409 attempt_conflict`. A successful save increments and returns the revision. Submit accepts only the latest revision, freezes the attempt, and repeated submission returns the immutable original response. Placement draft and submit routes use their separate placement contract.

The published synthetic Clean Code v1 module is served at `GET /api/v1/modules/clean-code`. Its allowlisted response has `schemaVersion`, `moduleSlug`, `version`, `title`, `estimatedMinutes`, `scenario`, ordered `lessons` with learning blocks and TypeScript/C# examples, plus a final challenge with four stable IDs for TS/.NET Junior/Mid. Expected findings and scoring stay server-side. The authored payload is `docs/mvp/clean-code/module.json`.

`GET /api/v1/modules/clean-code/progress?version=1` returns owner-scoped `{moduleSlug,version,completedLessonIds}`. `PUT /api/v1/modules/clean-code/lessons/{lessonId}/completion` accepts `{version,completed}` and returns the same projection. Completion is scoped to the immutable module version and must survive SQLite restart. Unknown lesson IDs and versions fail safely. A prior module version remains available to attempts pinned to that version.

## Proposed command and response schemas

All command bodies are JSON objects and all mutating routes require `Idempotency-Key`.

- `POST /api/v1/auth/request-link` accepts `{ "email": "string", "redirectPath": "string?" }` and always returns `{ "accepted": true, "retryAfterSeconds": "integer?" }` without account enumeration.
- `POST /api/v1/auth/consume-link` accepts `{ "token": "string" }` and returns `{ "session": { "id": "opaque", "expiresAt": "timestamp" }, "member": "MeDto" }`.
- `POST /api/v1/placements/start` accepts `{ "track": "ts|dotnet", "level": "junior|mid" }` and returns `{ "placementId": "opaque", "attemptId": "opaque", "contentVersion": "integer", "status": "assigned|pending" }`.
- `POST /api/v1/attempts` accepts `{ "contentStableId": "slug", "contentVersion": "integer", "kind": "dailyDiff|scenario|placement" }` and returns an `AttemptDto`.
- `PUT /api/v1/attempts/{id}/draft` accepts `{ "findings": "FindingInput[]", "designResponse": "string?", "reflection": "string?" }` and returns the owner-safe `AttemptDto`.
- `POST /api/v1/attempts/{id}/submit` accepts `{ "submissionNonce": "opaque" }` and returns `{ "attempt": "AttemptDto", "result": "ResultDto" }` with pending scores represented as null.
- `POST /api/v1/reflections` accepts `{ "attemptId": "opaque", "missedCategory": "category", "why": "string", "nextAction": "string" }`.
- `POST /api/v1/disputes` accepts `{ "attemptId": "opaque", "findingId": "opaque?", "scoreRevisionId": "opaque?", "reason": "string" }`.
- `POST /api/v1/admin/import` accepts `{ "sourceManifestId": "opaque", "contentStableIds": "slug[]", "dryRun": "boolean" }` and returns `{ "jobId": "opaque", "status": "validated|rejected|queued", "errors": "Problem[]" }`.
- `POST /api/v1/admin/reviews/{id}/score` accepts `{ "rubricVersion": "integer", "qualitativeScores": "object", "feedback": "string", "auditReason": "string" }`.

`AttemptDto` draft fields are bounded to 200 findings, 4,000 characters per explanation, and 20,000 characters for a design response. `FindingInput` requires `file`, `fromLine`, `toLine`, `category`, and `explanation`, with positive ordered lines and no duplicate finding IDs.

The UI route `/app/reviews/{attemptId}` maps to the API resource `/api/v1/attempts/{id}`. The UI route is a learner-facing Daily Diff workspace, while the API path is resource-oriented.

### Lifecycle constraints

Attempts may transition `draft -> submitted -> scoring_pending -> review_pending -> scored`. A member may abandon a draft, producing terminal `abandoned`. Submitted attempts cannot return to draft. Expired placement assignments become `expired` and cannot create attempts. A reused idempotency key replays the original response, while a different body returns `409 idempotency_conflict`.
## Import and privacy boundary

- The Phase 0 converter output is imported only through the admin/server path from authorized private storage.
- The importer validates schema/version, exact inventory policy, source refs, anchors, ranges, categories, and review metadata before creating a draft `ContentVersion` plus protected `PrivateKeyVersion`.
- Learner projections are explicit allowlists. Serializers must have projection tests proving no key, anchor, source ref, member identifier, or reviewer note can reach learner endpoints, frontend builds, logs, or demo fixtures.
- Cohort P1/P2 and participant records are excluded from app import. Fresh app placements require separate IDs and review evidence.
- `tools/check-private.sh` and the pre-push guard remain mandatory; private keys and score workbooks are never committed.

## Deterministic scoring and AI gate

- Daily Diff catch/miss/false-alarm matching is deterministic, one-to-one, and version-pinned. AI cannot change catch/miss.
- Qualitative scores and explanation quality remain pending until a human reviewer finalizes them.
- AI explanation scoring is feature-flagged off by default. Enabling requires real consented anonymized S2 evidence meeting the agreed threshold, measured cost, a selected model, and founder approval. The offline S2 evaluator's synthetic tests are not evidence.

## Required contract tests before implementation

- Role and ownership matrix rejects cross-member reads and member role escalation.
- Expired, reused, and invalid auth links are rejected without account enumeration.
- Content import rejects malformed/incomplete specs and keeps private keys out of every learner projection.
- Attempt creation pins content/rubric versions; submit and retries are idempotent.
- Duplicate findings and duplicate submission/bug pairs cannot inflate metrics.
- Placement assignment prevents form reuse and exposes pending design review correctly.
- Score revisions/disputes preserve audit history.
- AI remains disabled without consent and the approved S2 feature flag.

## Open founder/architecture decisions

- Exact hosting/email provider, pilot schedule, reviewer roster, and retention/deletion policy.
- Final first-slice content IDs and whether the first slice includes one or two Daily Diff variants plus a fresh placement pair.
- A/B fresh placements are the approved baseline; define assignment balance and retest timing before implementation. A third unseen form is deferred until another valid retest is needed.
- Concrete project names under `app/`, migration owner, and SQLite backup/restore procedure.
- Whether any internal manual paid-status field is needed; payment integration remains out of scope.

## BW-019–021 catalog and module registry contract

`GET /api/v1/catalog` returns the Code Review pillar with both currently published synthetic modules, unique and sorted by slug using ordinal order. Each module projection contains only `slug`, `title`, `status`, `synthetic`, and the selected current `version`:

The current `clean-code` module is published; the `how-senior-engineers-review-code` legacy module is also published.

```json
{
  "items": [{
    "id": "CR",
    "slug": "code-review",
    "title": "Code Review",
    "topics": ["testing", "clean-code"],
    "modules": [
      {"slug":"clean-code","title":"Clean Code: Order Discounts","status":"published","synthetic":true,"version":1},
      {"slug":"how-senior-engineers-review-code","title":"How Senior Engineers Review Code","status":"published","synthetic":true,"version":1}
    ]
  }],
  "nextCursor": null,
  "hasMore": false
}
```

`GET /api/v1/modules/{slug}` resolves the current published registry entry for that slug. The legacy review lesson retains its existing learner payload and local-only step progress behavior. Unknown or unpublished module slugs and exact version pins return `404 not_found` with a safe unavailable detail. The registry's current version is the highest published version; historical published versions remain addressable by the versioned lesson-progress API and stay immutable. The catalog lists one current published version per slug. Expected findings remain server-side.

The member journey is dashboard → roadmap → Code Review pillar → Clean Code: Order Discounts → first lesson. Each page reads the catalog and module APIs; no module list is duplicated in client code. The separate deep link `/app/modules/clean-code?lesson={lessonId}` remains supported.

`GET /api/v1/modules/{slug}/progress?version={version}` returns `{moduleSlug,version,completedLessonIds}` for the authenticated member only and uses `Cache-Control: no-store`. Completion writes to `PUT /api/v1/modules/{slug}/lessons/{lessonId}/completion` with `{version,completed}` and are idempotent for the member/module/version/lesson key. A fresh member or version starts with no completed lessons. After refresh or sign-in, absent an explicit `lesson` query parameter, the client selects the first incomplete lesson; if all are complete, it presents the final challenge or a clear all-complete state. An explicit lesson deep link stays selected. Starting the final challenge searches the member's paged draft list for the same content ID, version, and kind and resumes that draft before creating a new attempt.

## Signup and password authentication contract

For local app use, ordinary learners may create a new account with email/password. This does not authorize production rollout, external email, paid services, real member imports, or staff self-assignment.

`POST /api/v1/auth/signup` accepts `{ "email": "learner@example.test", "password": "at-least-12-characters" }` and returns 201 with the same safe `MemberProfileDto` representation as `GET /api/v1/me`. `POST /api/v1/auth/login` accepts the same fields and returns 200 with that representation. The API never returns a session ID, password, normalized address, or member ID. Passwords are not trimmed. The server normalizes email only for lookup and uniqueness; ASP.NET Core Identity password hashing and verification are used.

Both successful endpoints rotate the session and set the existing `bw_session` cookie: `HttpOnly`, `SameSite=Strict`, 8-hour expiry, `Path=/api/v1`, and `Secure` on HTTPS. Responses use `Cache-Control: no-store`. Logout revokes the current cookie and any supplied bearer session, clears the cookie, and returns 204. Cookie-authenticated mutations reject a present `Origin` that does not match the configured Web origin. The same-origin Next.js proxy forwards that header. Authenticated API responses are not cached.

`POST /api/v1/auth/logout` accepts no body and returns 204 after revoking the current cookie session and clearing the cookie.

Signup returns 400 `invalid_request` for malformed email/password fields. A duplicate registered email or an email digest already reserved to a legacy/staff member returns the same 409 `account_unavailable` response. Signup never links to or merges an existing member record. Login returns generic 401 `invalid_credentials` for unknown email or wrong password. Repeated signup/login attempts return 429 `rate_limited` with `Retry-After`; the response does not expose whether an email exists. New accounts receive ordinary member role only. Reviewer/admin roles continue to come from server configuration.

Test-link authentication is disabled by default and is fixture-only: the legacy `request-link` / `consume-link` path cannot create or authenticate password accounts. Tests may enable it only with explicit `BUILDWISE_ENABLE_TEST_LINKS=true`, isolated synthetic invites, a disposable database, and an in-temp token sink. Normal learner UI has no invite or token form.

Email verification and password recovery are not implemented because no email delivery provider is configured. Do not display a successful email verification or recovery message.

## Course choice after signup

After sign-in, the default destination is `/app/roadmap` (the Courses screen). A supplied `returnTo` is accepted only for explicit internal course paths under `/app/modules/` or the Courses screen; external URLs, `//` paths, backslashes, and other routes are ignored and fall back to Courses. Guest visits to a course route sign in and return to that valid internal course. Course choice does not require a placement attempt, profile preferences, or consent. Preferences are requested inline only when a challenge needs them, and optional placement/consent remains separate from basic account access. Course cards come from the live published catalog and show real per-member progress only where the module has persistent progress.

The first Courses screen lists **How Senior Engineers Review Code** and **Clean Code** from the published catalog. Future published entries appear dynamically; planned topics remain separate and are not presented as working courses. Learners can switch courses freely, and each module/version progress record is restored for the same member after refresh, logout/login, and API restart.


