# Daily Diff 004: catalog cache (TypeScript) · mid-level

**Context:** the catalog API of a multi-store shop platform (Express 5, TypeScript, SQLite). Each shop owner signs in through the platform gateway, which passes their store id in `X-Store-Id`. About 3,000 stores, and the catalog page is the busiest endpoint.

The database team asked for less load on the catalog query, so an AI coding assistant was asked to add caching. Its pull request is open: **review it like a real PR**, then fix it in your own **private** copy of the repo (GitHub "Import repository", not a public fork) with tests.

## Run it

Requires Node 24+.

```
npm install
npm test
npm start
```
