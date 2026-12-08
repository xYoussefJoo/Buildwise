# Daily Diff 002: CSV export (.NET)

**Context:** the same internal "people directory" API as Daily Diff 001 (ASP.NET Core minimal API on .NET 10, Dapper, SQLite), behind the company VPN; the gateway handles authentication. The directory holds about 120,000 employees and contractors.

HR wants to open the user list in Excel, so an AI coding assistant was asked to add a CSV export. Its pull request is open: **review it like a real PR**, then fix it in your own **private** copy of the repo (GitHub "Import repository", not a public fork) with tests.

## Run it

Requires the .NET 10 SDK.

```
dotnet test
dotnet run --project src/People
```
