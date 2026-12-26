# Phase 0 alignment and first-slice proposal

Date: 2026-12-19
Status: implementation baseline, founder decisions still open

## Existing implementation

- Clean Architecture projects exist under `app/src/Domain`, `Application`, `Infrastructure`, and `Api`.
- Attempts support create, draft, immutable submit, ownership checks, and idempotency.
- Contract, domain, application, infrastructure, and HTTP smoke tests have passed locally.

## First-slice proposal

The implementation wave covers a synthetic, invite-only journey with one temporary Daily Diff identifier, one fresh placement form per active track, deterministic findings, pending human qualitative review, and reflection-ready result data.

No cohort placement IDs, member data, answer keys, payment fields, live AI scoring, or external email delivery are included.

## Decisions recorded for implementation

- Persistence remains in-memory until the application boundary is stable. EF migration work follows as a separate adapter.
- Authentication uses a single-use in-memory invite token and a server-side session abstraction for local verification. No production secrets or email provider are configured.
- Placement assignment uses unseen A/B forms and records exposure. Retest timing remains a founder decision.
- Deterministic catch/miss matching is independent from qualitative human review.

## Open founder decisions

Recorded 2026-12-26. No values are invented; each item stays `BLOCKED` until the founder supplies an explicit decision.

| Decision | Status | Owner | Date recorded | Blocks |
|---|---|---|---|---|
| Exact first-slice content IDs | BLOCKED | founder | 2026-12-26 | private answer-key import, real content projection |
| A/B placement assignment balance and retest timing | BLOCKED | founder | 2026-12-26 | retest policy; synthetic `ts-a`/`ts-b`/`dotnet-a`/`dotnet-b` fixtures used locally |
| INC-06 level resolution (catalog `mid` vs private specs `junior`) | BLOCKED | founder | 2026-12-26 | INC-06 import |
| 18-view visual approval | BLOCKED | founder | 2026-12-26 | frontend implementation; review frames under `docs/mvp/design/` |
| Hosting and email provider | BLOCKED | founder | 2026-12-26 | real email delivery, durable sessions/deployment |
| Content reviewer roster and dates | BLOCKED | founder | 2026-12-26 | human design review queue assignments |
| Retention/deletion policy | BLOCKED | founder | 2026-12-26 | data lifecycle and deletion jobs |
| Private beta timing | BLOCKED | founder | 2026-12-26 | invite rollout |

Implementation uses synthetic fixtures and in-memory/SQLite adapters only; no cohort P1/P2, public Daily Diff 001, payment fields, live AI scoring, or real member data.
