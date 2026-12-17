# Buildwise Phase 0B backend report

## Status

Phase 0B launch hardening is locally complete. MVP work remains deferred. Remote release verification and founder-controlled launch gates remain blocked.

## Completed by workstream

### Security Engineer

- Updated tools/check-private.sh to fail closed when Git or temporary-file operations fail.
- Added fake-Git regression cases to tools/test-check-private.sh for ls-files, rev-list, diff-tree, and cat-file failures.
- Evidence: privacy suite **16/16 passed**; direct guard returned clean.

### Cohort Operations Engineer

- Updated cohort/forms/README.md to collect findings rather than participant scores.
- Added exercise IDs for multiple Week 1 Daily Diffs, separate repo/postmortem/design links, and explicit consent_claude gating.
- Split recruitment readiness from cohort launch readiness in docs/cohort-runbook.md.
- Evidence: node --test tools/cohort-docs.test.mjs **38/38 passed**. Original UTF-8 content was preserved.

### Validation Engineer

- Strengthened tools/exercise-spec/build.mjs and tests for complete specs, source/files/lines metadata, ranges, categories, duplicate bug IDs, and the existing 15-exercise inventory.
- Strengthened tools/scoring-eval/evaluate.mjs for duplicate pairs, consent, opaque IDs, SHA-256 member hashes, and direct identifier rejection.
- Evidence: scoring **4/4**, exercise-spec **5/5**, all **15** specs generated.

### GitHub Release Engineer

- Audited local branches read-only. Daily Diffs 002-005 are local feature branches whose parent commits are already in main; the feature commits themselves are not in main.
- No verified remote refs, PR URLs, labels, branch-protection state, or placement-repository visibility could be obtained. daily-diffs/README.md was not changed and no guessed links were added.

## Integration verification

- Scores workbook: **15/15**.
- Tracked-private scan: **clean**.
- git diff --check: **clean**; only pre-existing line-ending warnings.
- No intentional exercise defects, answer keys, participant data, pushes, PRs, permission changes, or MVP code were changed.

## Remaining blockers and founder actions

- Restore authenticated network access to GitHub and NuGet, then rerun remote audit and blocked .NET/proof tests in an isolated clean checkout.
- Founder must approve publication strategy and complete senior sign-offs, signup URL/deadline, Discord setup, private placement permissions, and two-account dry run.
- Keep launch readiness pending until those human and remote gates have tangible evidence.
