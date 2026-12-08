# Daily Diff 003: login rate limit (TypeScript)

**Context:** a small accounts API (Express 5, TypeScript, SQLite). The company's load balancer sits in front of it and forwards each request.

Security asked for brute-force protection on login after a credential-stuffing attempt, so an AI coding assistant was asked to rate-limit failed logins. Its pull request is open: **review it like a real PR**, then fix it in your own **private** copy of the repo (GitHub "Import repository", not a public fork) with tests.

## Run it

Requires Node 24+.

```
npm install
npm test
npm start
```
