# Buildwise Phase 0 readiness checklist

Updated: 2026-12-17

This checklist tracks evidence for cohort validation and launch preparation only. It does not authorize MVP implementation.

## Done with local evidence

- Repository preflight: clean `main` checkout before work; remote configured as `origin` (`https://github.com/xYoussefJoo/Buildwise.git`).
- Agent A removed superseded interview-first routing, added four copy-ready form specifications, and added a unified launch/dry-run gate. `node --test tools/cohort-docs.test.mjs`: **36/36 passed**.
- Agent C added version 1 exercise specs, strict anchors/categories/ranges/alternate categories, explanation rules, and exact inventory validation. `node --test tools/exercise-spec/build.test.mjs`: **5/5 passed**; converter generated all **15** expected private specs.
- Agent E added a dependency-free S2 evaluator and protocol. `node --test tools/scoring-eval/evaluate.test.mjs`: **3/3 passed**; no live model calls or member data.
- Ordinary TypeScript Daily Diff tests: 001 **4/4**, 002 **2/2**, 003 **2/2**, 004 **3/3**, 005 **3/3**.
- Placement TypeScript tests: P1 **5/5**, P2 **6/6**; incident TypeScript **3/3**.
- Scores workbook synthetic tests: **15/15** (no live workbook overwritten).
- Daily Diff 005 .NET tests: **3/3** (warnings only).
- Privacy checks: `tools/test-check-private.sh` **12/12** and `tools/check-private.sh` **clean** via Git Bash.
- Agent D completed a read-only remote audit; no unverified links were added.

## Remaining local verification / blockers

- Daily Diff .NET 002, 003, 004; incident .NET; and private placement .NET proof projects are blocked by `NU1301` because `api.nuget.org:443` is unreachable in this sandbox. Re-run in an authorized network-enabled environment.
- `private/diff-verify-all.sh` and placement `private/placement/verify/run-all.sh` were not run because they switch branches/checkouts; run only serially in a clean isolated checkout with scoped private resources.
- S3 blind senior sign-off for placement, Daily Diffs 004/005, and incident tracks is still pending. Intentional planted defects remain unchanged.
- Remote PR/branch/label/mergeability status and private placement repository visibility/permissions are unverified: `git ls-remote` could not connect to GitHub and `gh auth status` reported an invalid token.

## Founder-blocked gates

- Published signup URL and signup/consent responses are not established.
- Senior availability, revised senior response deadline (existing message has stale `2026-12-12`), and blind sign-offs are not established.
- Discord server/channel permissions and two-account end-to-end dry run are not established.
- Any price, payment handle, and final pre-sale deadline remain founder decisions; no values were invented.
- Remote publication requires founder authorization after senior review; no pushes, PR creation, branch protection, collaborator changes, or visibility changes were performed.

## Deferred by scope

- MVP, production app, database/account/billing implementation, public launch, live model calls, participant data handling, remote publication, branch protection, collaborator invites, and permission changes.
## Execution deviations

- The requested A–E wave was scheduled across the four available agent slots: A–C launched first, D after B completed, and E after A/C/D completed. No workstream was run sequentially by the lead.
- The shared `C:\Users\Youssef Gamal\.team\decisions.md` and `report-backend.md` could not be updated because the sandbox denies writes outside `N:\dev-workshop`; this checklist is the in-repository evidence report.
- S2 evaluator also requires `consent_claude=true` in addition to reuse consent, matching `Members!claude_allowed`.


## Phase 0B launch hardening evidence (2026-12-17)

- Security guard now fails closed on Git rev-parse, ls-files, rev-list, diff-tree, cat-file, and temporary-file failures. tools/test-check-private.sh: **16/16 passed**; direct guard: **clean**.
- Cohort forms now collect findings and evidence links, support two Week 1 Daily Diffs, separate repository/postmortem submissions, and gate AI scoring on consent_claude. Recruitment and launch readiness are separate. node --test tools/cohort-docs.test.mjs: **38/38 passed**.
- Validation now rejects duplicate submission_id + bug_id rows, weak identifiers, direct identifying fields, incomplete specs, duplicate bug IDs, invalid ranges, and malformed source/file metadata. Scoring tests: **4/4**; exercise-spec tests: **5/5**; all **15** private specs still generate.
- Workbook regression: **15/15**. Tracked-private scan: **clean**. git diff --check: **clean** (only existing line-ending warnings).
- GitHub audit remains read-only: local 002-005 branches are child commits whose parents are already in main, but feature branches are not integrated; cached remote refs have no verified 002-005 practice refs.

## Phase 0B remaining blockers

- GitHub port 443 and authentication remain unavailable, so PR bases, labels, branch protection, integration status, and private placement repository visibility cannot be verified remotely.
- .NET projects that previously hit NU1301 still require an authorized network-enabled environment for restore and proof verification.
- Branch-switching private proof runners remain deferred until a clean isolated checkout is available.
- Founder approval is still required before any remote branch/PR publication, permission change, or placement repository change.
