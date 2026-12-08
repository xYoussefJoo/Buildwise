# Daily Diffs

Each folder is a small, runnable app. Its Daily Diff is an open pull request, "written by AI", with 1–3 hidden defects.

## How to do one

1. Read the folder's `README.md` for context.
2. Open its pull request and review it like a real PR: **what is wrong, why it matters, and how you would fix it.**
3. Write your findings in the form or doc you were sent, **not as PR comments**, so other people can't see them.
4. Optional: check out the branch, fix the bugs, and add a test that would have caught each one.

**These pull requests are practice material: never merge them.** Each one carries the label `practice: do not merge`, and each targets its own locked base branch (`practice/<nnn>-base`), never `main`, so it can't be merged.

You are scored on bugs caught, bugs missed, false alarms, time taken, and how clearly you explain each finding.

| # | Folder | Stack | Pull request |
|---|---|---|---|
| 001 | `001-user-search` | Express 5 · TypeScript · SQLite | "Add user search endpoint" (used in interviews) |
| 002 | `002-csv-export-ts` / `002-csv-export-dotnet` | TypeScript / Node · C# / .NET 10 | "Add CSV export of users" (cohort week 1) |
| 003 | `003-login-rate-limit-ts` / `003-login-rate-limit-dotnet` | TypeScript / Node · C# / .NET 10 | "Rate-limit failed logins" (cohort week 1) |
