# Buildwise Phase 1A approval

Date: 2026-12-17
Approval source: founder response `do it` to the Phase 1A recommendation.

## Locked baseline

- Start a private, invite-only MVP while the founding cohort continues. Keep public launch and payment gates unchanged.
- Active executable tracks: TypeScript / Node and C# / .NET.
- Pilot levels: Junior and Mid. Senior remains planned.
- Go is decision content only; it is not an executable track or route in this pilot.
- Treat existing INC-06 source specs as Junior source truth until the catalog level is explicitly reconciled; do not silently rewrite private specs.
- Use fresh app-only A/B placement forms. Never reuse cohort P1/P2 or public Daily Diff 001 for app baseline or retest evidence.
- Keep live AI scoring disabled until real consented S2 evidence supports it. `aiAllowed` is content capability only; `consent_claude`/`claude_allowed` and anonymization remain mandatory.
- Exclude payment integration and commercial fields from this private MVP.
- Preserve private answer keys, cohort placement forms, member data, and Phase 0 human/remote gates.

## Approved next gate

Proceed to the 18-view design brief and stable API/content contracts. Do not start application implementation until those artifacts are reviewed and accepted. The first implementation wave must be one vertical slice with synthetic fixtures and explicit privacy tests.

## Still required before coding

- Approve the first vertical-slice content IDs.
- Approve exact placement assignment/retest timing and provisional human-review states.
- Review the 18-view design brief.
- Review role matrix, DTO/OpenAPI contracts, import owner, migration owner, and server-side content projection tests.
- Keep existing cohort senior sign-offs, remote GitHub verification, .NET/NuGet verification, signup, Discord, private permissions, and dry-run gates independent.
