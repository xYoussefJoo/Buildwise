# Daily Diff 003: login rate limit (.NET)

**Context:** a small accounts API (ASP.NET Core minimal API on .NET 10, Dapper, SQLite). The company's load balancer sits in front of it and forwards each request.

Security asked for brute-force protection on login after a credential-stuffing attempt, so an AI coding assistant was asked to rate-limit failed logins. Its pull request is open: **review it like a real PR**, then fix it in your own **private** copy of the repo (GitHub "Import repository", not a public fork) with tests.

## Run it

Requires the .NET 10 SDK.

```
dotnet test
dotnet run --project src/Accounts
```
