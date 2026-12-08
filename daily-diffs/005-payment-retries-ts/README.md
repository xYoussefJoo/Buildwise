# Daily Diff 005: payment retries (TypeScript) · mid-level

**Context:** the order service of an online shop (TypeScript, SQLite). A background worker captures payment for new orders through the card provider's API (`src/payments.ts`). In production, several worker processes run at once.

Customers complained that a single timeout from the provider marks their order **failed** for good, so an AI coding assistant was asked to retry failed captures. Its pull request is open: **review it like a real PR**, then fix it in your own **private** copy of the repo (GitHub "Import repository", not a public fork) with tests.

## Run it

Requires Node 24+.

```
npm install
npm test
```
