# Daily Diff 002: CSV export (TypeScript)

**Context:** the same internal "people directory" API as Daily Diff 001 (Express 5, TypeScript, SQLite), behind the company VPN; the gateway handles authentication. The directory holds about 120,000 employees and contractors.

HR wants to open the user list in Excel, so an AI coding assistant was asked to add a CSV export. Its pull request is open: **review it like a real PR**, then fix it in your own **private** copy of the repo (GitHub "Import repository", not a public fork) with tests.

## Run it

Requires Node 24+.

```
npm install
npm test
npm start        # http://localhost:3000/users/1
```
