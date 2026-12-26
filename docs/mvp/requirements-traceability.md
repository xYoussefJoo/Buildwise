# Phase 4 requirements traceability

| Requirement | Implementation target | Evidence target | Status |
|---|---|---|---|
| Single-use invite sign-in | Application auth service and API endpoints | auth tests for expiry, reuse, safe response | in progress |
| Track/preferences selection | member preference command | ownership and validation tests | planned |
| Fresh A/B placement assignment | placement service and exposure repository | unseen assignment tests | in progress |
| Placement draft and immutable submit | existing attempt handlers plus placement commands | HTTP and domain tests | in progress |
| Deterministic scoring | one-to-one finding matcher | scoring unit tests | in progress |
| Pending human design review | result DTO and review state | privacy/result tests | in progress |
| Safe result and next action | learner result projection | projection tests | planned |
| Reflection | reflection command and repository port | ownership tests | planned |
| Privacy boundary | learner DTO allowlists and contract tests | private-field scan | passing baseline |
| Two-account dry run | authenticated member/admin integration test | E2E evidence | synthetic member-only slice passed 2026-12-26 (`app/tests/Api.Integration`); admin role still blocked on real auth/admin slice |

Verified 2026-12-26 via MCP bridge `run_gate`: build 0 warnings/0 errors; 7/7 .NET suites; 3/3 contract tests; `git diff --check` clean. Authenticated ownership evidence: `report-backend.md`.
