# Daily Diff 001: user search

**Context:** a small internal "people directory" API (Express 5, TypeScript, SQLite). It runs behind the company VPN; authentication is handled by the gateway in front of it.

The admin UI needs a people picker, so an AI coding assistant was asked to add a search endpoint. Its pull request is open: **review it like a real PR.**

## Run it

Requires Node 24+.

```
npm install
npm test
npm start        # http://localhost:3000/users/1
```
