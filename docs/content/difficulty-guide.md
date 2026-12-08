# Difficulty guide: junior vs mid-level exercises

Roadmap spike S3. Every Daily Diff is tagged `junior` or `mid` (`level` in the exercise spec). This guide decides which.

## Rules for every exercise (both levels)

- **3 planted bugs, from at least 2 different categories** (the fixed 8: security, data, design, testing, debugging, performance, tooling, communication).
- **3–5 distractors:** code that looks suspicious but is correct, each with a reason a careful reviewer would accept.
- **Proof tests** (private) that fail if a planted bug is removed by accident, and a fix check where a fix is non-obvious.
- **Realistic PR description:** confident and tidy, "all tests pass", written the way an AI assistant writes them.
- **Track parity:** the TypeScript and .NET versions plant the same bugs, so scores compare.
- **The PR's own tests pass.** Never plant a bug that a failing test would reveal.

## What makes it junior or mid

| | Junior | Mid |
|---|---|---|
| **Where the bug is visible** | In the changed lines themselves | Only by connecting the change to code elsewhere (another file, the existing routes, the data model) |
| **What you must imagine** | One request at a time | Several requests, users, tenants or workers over time: concurrency, caching, retries, partial failure |
| **Typical bugs** | Injection, N+1, missing validation, off-by-one, a test that only checks the status | Cross-tenant leaks, cache invalidation, check-then-act races, non-idempotent retries, unbounded retries or growth, a test that covers one tenant or one worker |
| **How the code looks** | Small slips in otherwise plain code | Clean and idiomatic; the bug is in what is **missing** (a key part, an invalidation, an atomic claim, a cap) |
| **Size of the PR** | 60–110 changed lines | 110–200 changed lines |
| **Expected review time** | 10–20 minutes | 20–30 minutes |
| **Distractors** | Obvious "looks odd" items | Real-looking smells that are actually fine (a TTL value, a lock, a background timer) |

## Checklist before a senior signs off

1. A careful mid-level reviewer finds all 3 bugs within the expected time; a junior finds at most 1–2 without help.
2. No bug depends on trivia (a framework quirk you'd only know by memory).
3. Each bug has one clear fix that the answer key states.
4. Line anchors in `private/exercise-keys.mjs` resolve (`node --test tools/exercise-spec/build.test.mjs`).
