# Frontend Design Gate Plan — Round 2 (Complete 18-View Gate)

> Writer: Antigravity — derived from: `plan.md` (Round 2 Tasks 13–14) — status: done (report-frontend.md) — updated: 2026-12-26

## Tasks addressed

- **Task 13 (Round 2):** Produce the remaining 12 of 18 founder-reviewable desktop frames (`01`, `02`, `04`, `08`, `09`, `10`, `11`, `12`, `14`, `16`, `17`, `18`) as self-contained HTML/CSS/JS (zero external network dependencies) under `N:\dev-workshop\docs\mvp\design\`, plus a dedicated responsive variant of the most complex workspace (`13-daily-diff-workspace-mobile.html`), and update `N:\dev-workshop\docs\mvp\design\index.html` to link all 18 views + responsive variant.
- **Task 14 (Round 2):** Verify all frames using Playwright headless rendering (`1440x900` desktop + `390x844` narrow viewport for complex workspaces), validate interactive state transitions, check zero console/page errors, zero horizontal overflow, WCAG AA semantic/focus/contrast compliance, and run a static privacy & external-dependency scan; record real evidence in `C:\Users\Youssef Gamal\.team\report-frontend.md`.

## Skills applied (`N:\skill-for-development\skills.md`)

- `design-taste-frontend` — dense engineering-workbench composition, clear hierarchy, anti-slop discipline (no gratuitous gradients, no nested card clutter).
- `awesome-design-md` & `design-system` — locked `--bw-*` token set across every frame (`#111317` graphite, `#F7F7F4` off-white, `#22E58B`/`#085C35` electric green, `#F0EEFA`/`#473A9E` subtle lavender).
- `web-design-guidelines` & `frontend-a11y` — semantic landmarks (`header`, `nav`, `main`, `aside`), explicit `<label for>`, `aria-live="polite"`, `role="alert"`, `:focus-visible`, non-color status cues (text + SVG icon + `+`/`-`), SVG text alternatives, WCAG AA contrast.
- `make-interfaces-feel-better` — `tabular-nums`, `text-wrap: balance`/`pretty`, explicit CSS transition properties (no `transition: all`), >= 40px hit areas, concentric radii, `prefers-reduced-motion`.
- `playwright-cli` — headless browser verification at `1440x900` and `390x844` plus PNG screenshot inspection.

## UI structure & 12 remaining frames + responsive variant

| # | Route | File | Role | Required States Covered |
|---:|---|---|---|---|
| 01 | `/` | `01-public-landing.html` | Public | `ready`, `loading`, `unavailable`, `error`, `validation` |
| 02 | `/curriculum` | `02-public-curriculum.html` | Public | `ready`, `loading`, `empty`, `error`, `planned` |
| 04 | `/onboarding` | `04-onboarding.html` | Member | `ready`, `loading`, `validation`, `consent-info`, `saved`, `error` |
| 08 | `/app` | `08-dashboard.html` | Member | `active`, `loading`, `empty`, `no-recommendation`, `error` |
| 09 | `/app/roadmap` | `09-seven-pillar-roadmap.html` | Member | `ready`, `loading`, `empty`, `locked`, `error` |
| 10 | `/app/roadmap/[pillarSlug]` | `10-pillar-module-library.html` | Member | `ready`, `loading`, `empty`, `locked`, `error` |
| 11 | `/app/modules/[moduleSlug]` | `11-visual-lesson.html` | Member | `ready`, `loading`, `missing`, `unavailable`, `validation`, `error` |
| 12 | `/app/exercises` | `12-exercise-library.html` | Member | `ready`, `loading`, `empty`, `locked`, `error` |
| 13m | `/app/reviews/[attemptId]` (mobile) | `13-daily-diff-workspace-mobile.html` | Member | `active`, `loading`, `autosave`, `no-files`, `validation`, `submit-error`, `pending` (tabbed 390px pane switcher + sticky action bar) |
| 14 | `/app/scenarios/[attemptId]` | `14-structured-scenario-workspace.html` | Member | `active`, `loading`, `empty`, `validation`, `save-error`, `pending` |
| 16 | `/app/mistakes` | `16-mistake-map.html` | Member | `active`, `loading`, `empty`, `insufficient`, `validation`, `error` |
| 17 | `/app/progress` | `17-progress.html` | Member | `active`, `loading`, `no-retest`, `pending`, `insufficient`, `error` |
| 18 | `/admin` | `18-admin.html` | Founder / Admin / Reviewer | `ready`, `loading`, `empty`, `import-validation`, `denied`, `conflict`, `pending`, `error` |

## Design & boundary rules

1. **Zero external dependencies:** No Google Fonts, CDNs, external images, or `fetch()` calls. Inline SVGs and system font stacks only.
2. **Privacy & scope boundaries:**
   - Never expose private answer keys (`alsoAccept`, `redHerrings`, `answerKey`, `sourceRef`, `notBugs`, `bugs`).
   - Never reuse cohort P1/P2 (`pl-p1`, `pl-p2`) or public `DD-001` (`DEMO-001`) as scored baseline exercises (placement/progress frames explicitly note exclusion per checklist).
   - Never imply payment processing, certification, public launch, or live AI scoring before S2 gate approval.
   - Never render admin controls in learner/member navigation (`04`–`17`); Frame `18` exposes explicit `403 permission_denied` state when tested as a learner role.
3. **DTO & domain alignment (`docs/mvp/api-contracts.md`):**
   - 7 Pillars: `CR`, `DE`, `TD`, `SD`, `TR`, `AE`, `EP`.
   - 8 Mistake Categories: `security`, `data`, `design`, `testing`, `debugging`, `performance`, `tooling`, `communication`.
   - 6 Scenario Domains in Frame 14: Data Engineering (`DE-01`), Technology Decisions (`TD-01`), System Design (`SD-01`), Incident (`INC-06`, level reconciliation marked pending), Agentic Engineering (`AE-01`), Capstone (`CAP-01`).
   - Separate deterministic catch metrics from human design scores (never combine into one fake engineering score).

## Ordered steps

1. Write this updated `plan-frontend.md`.
2. Build Wave A remaining frames: `01-public-landing.html`, `02-public-curriculum.html`, `04-onboarding.html`.
3. Build Wave B remaining frames: `08-dashboard.html`, `09-seven-pillar-roadmap.html`, `10-pillar-module-library.html`, `11-visual-lesson.html`, `12-exercise-library.html`, `14-structured-scenario-workspace.html`.
4. Build Wave C frames & responsive variant: `16-mistake-map.html`, `17-progress.html`, `18-admin.html`, `13-daily-diff-workspace-mobile.html`.
5. Update `docs/mvp/design/index.html` to link all 18 desktop views + responsive mobile variant.
6. Run Playwright verification (`1440x900` on all 20 HTML files, `390x844` on `04`, `08`, `11`, `13-daily-diff-workspace-mobile`, `14`, `16`, `17`, `18`), click through state switchers, check zero console errors, zero horizontal overflow, and inspect captured screenshots visually.
7. Run static privacy/external-dependency scan across all `docs/mvp/design/*.html` plus `git diff --check`.
8. Write `C:\Users\Youssef Gamal\.team\report-frontend.md` with exact paths, real command output, deviations, and status.

## Verification plan

- Static scan (`Select-String` / Node): confirm zero `https?://` asset/network references, zero banned private/cohort strings (`alsoAccept`, `redHerrings`, `pl-p1`, `pl-p2`, `answerKey`, `sourceRef`, `InstaPay`, `EGP`, `DEMO-001`), and `git diff --check`.
- Headless Playwright verification (`playwright-cli` over ephemeral `127.0.0.1` static HTTP server): verify every page renders at `1440x900` and complex workspaces at `390x844` with `scrollWidth <= innerWidth`, zero JS console errors, interactive state switches working across every state button, and PNG screenshot visual review.

## Risks / open questions

- Open founder decisions (exact content IDs, INC-06 level, placement retest timing, hosting/email provider, reviewer roster, retention, beta timing) remain `BLOCKED` and are represented transparently in `12`, `14`, `17`, and `18` rather than invented.
- No production frontend routes (`app/web/`) are created in this round.
