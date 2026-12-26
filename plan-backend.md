# Buildwise Round 2 backend plan | 2026-12-26
Completed. See report-backend.md for verification. Tasks 9–12 correspond to vertical slice 3–6.

1. Start with failing result and replay tests. Preserve submit response compatibility, score versioned synthetic content through a private port, store only counts and pending state, and enforce ownership before result access.
2. Test exact serialized learner fields including nested records, then exercise a static source, fixture and log guard with synthetic negative cases.
3. Test repository updates, ownership, session expiry/revocation, placement, reflections and immutable submissions on a fresh SQLite file and reopen. Pin cached EF SQLite 10.0.16 with local-only restore. Apply an initial migration at startup. Keep memory implementations for unit tests.
4. Run failing two-account HTTP scenarios before API wiring, verify the same database after process restart. Review security, standards and task compliance. Run API build, every console suite, Node contracts, PowerShell guard and git diff --check. Record evidence and deviations in both report copies.

No founder decisions, real content, shared documentation, frontend changes, network restore or commit. Use Round 2 field names and leave qualitative and explanation scores null. Claude Security lacks the requested entry, so apply local ECC security-review guidance.
