# Buildwise Phase 1A review record

Date: 2026-12-17
Status: review complete; founder approval required before implementation

## Review evidence

Three read-only subagents reviewed the Phase 1 handoff, MVP PRD, catalog, master curriculum, existing roadmap, Phase 0 readiness, exercise inventory, and repository state.

- Repository is clean on `main` at commit `7a39202` and has no `app/`, `api/`, or `web/` application tree.
- Catalog metadata is internally coherent: 21 instances total, 20 scored/evaluable plus one demo, two active executable tracks (TypeScript and .NET), Go decision content only, and four excluded cohort placement specs.
- All 11 catalog `sourceSpecId` references resolve to existing private exercise IDs. The four excluded IDs match the sealed cohort placement specs.
- Existing Phase 0 gates remain independent: senior sign-offs, remote GitHub verification, .NET/NuGet verification, signup, Discord, private permissions, and two-account dry run.

## Conflicts requiring founder decisions

1. **Start timing:** the existing roadmap starts MVP work after Gate A in mid-March 2027; this handoff proposes an early private MVP while the cohort continues. Record an explicit early-start decision without changing public-launch or payment gates.
2. **First slice:** the catalog contains 20 evaluable instances, while the roadmap describes a larger eventual launch inventory. Approve a narrow first vertical slice and keep planned items unavailable.
3. **Tracks and levels:** keep TypeScript and .NET active; keep Go as decision content only; pilot Junior and Mid; defer Senior.
4. **INC-06 level:** the catalog marks both incident instances `mid`, while existing private specs declare them `junior`. Resolve before import; do not silently rewrite source specs.
5. **AI permission:** catalog `aiAllowed` is content capability, not blanket member consent. Enforce `consent_claude`/`claude_allowed` and anonymization; keep live AI scoring off until real S2 evidence.
6. **Placements:** choose A/B versus A/B/C, assignment balance, exposure tracking, and retest timing. App placements must be fresh and never reuse cohort P1/P2 or public DD-001.
7. **Roles and contracts:** lock member, founder/admin, reviewer ownership, invite authority, score/revision/dispute states, DTOs, and OpenAPI contracts before parallel implementation.
8. **Content boundary:** import converter output server-side only and expose allowlisted learner projections. Never bundle private specs, answer keys, cohort placements, or member data in frontend assets, logs, or previews.
9. **Commercial scope:** decide whether the private MVP tracks manual paid status or excludes commercial fields. No payment integration or paid release is authorized by this review.
10. **Design gate:** approve 18 individually readable views plus responsive, loading, empty, error, pending-review, and validation states before frontend coding.

## Proposed Phase 1A approval checklist

- [ ] Early private MVP start approved while cohort validation continues.
- [ ] First vertical slice content IDs approved.
- [ ] Active tracks and levels approved: TypeScript/.NET; Junior/Mid; Go decision content only.
- [ ] INC-06 level reconciled.
- [ ] Placement pool and retest policy approved.
- [ ] Role matrix, state enums, DTO/OpenAPI boundary, and content-import owner approved.
- [ ] Server-side private/public content projection and AI-consent rules approved.
- [ ] Commercial fields/payment exclusion decision recorded.
- [ ] 18-view design brief approved before frontend implementation.

## Safe next step

Obtain founder approval on this checklist, then produce the design and technical contract gate. Implement one reviewed vertical slice only after that gate. Keep the cohort, remote publication, and Phase 0 human approvals independent.

No MVP code, database, auth, frontend, or production changes were started in this review.
