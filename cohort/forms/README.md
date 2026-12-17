# Cohort form specifications

These are copy-ready specifications for Google Forms. They deliberately contain no live URLs and no placement answers. Build each form only after the founder confirms the destination and access permissions.

## Shared response rules

- Collect `member_id` (`M01`?`M25`) as a short answer or prefilled value. Do not ask for a name or email again when the organizer can prefill the member ID.
- Include `track` only on forms that need track-specific routing (placement and weekly submissions). Use exactly `TypeScript` or `.NET`, matching `Members!track`.
- Include `week` on recurring forms when a single form is reused. Use numbers `0`?`8`, matching the workbook dropdowns.
- Keep repository and document links in response data accessible only to the organizer and assigned reviewers. Never ask members to paste placement answers.

## Placement findings form (week 0 and week 8)

Use one form for both checkpoints, with a required `week` choice of `0` or `8`. The organizer pre-fills `member_id` and `track` and sends only the assigned form/repo link.

| Field | Type | Workbook destination |
|---|---|---|
| `member_id` | prefilled short answer | `Placement!member_id` (organizer verifies) |
| `track` | prefilled choice: `TypeScript` / `.NET` | routing and audit only; matches `Members!track` |
| `week` | required choice: `0` / `8` | routes the response to the correct checkpoint |
| `findings` | required paragraph; one finding per block with file/line, what is wrong, why it matters, and how to fix it | organizer maps findings to the private rubric and enters `Placement!w0_caught` or `Placement!w8_caught` |
| `minutes` | required number | organizer records timing evidence; never treated as a member score |
| `design_link` | required URL to the member's private Google Doc | private evidence link; do not paste answer text into the form |

Do not ask members for caught points or design points. Do not show a correct-answer list, explanation, or walkthrough in the form. The organizer or senior reviewer scores the findings and design answer, then fills the workbook.

## Weekly submission form (weeks 1?8)

Use one form with a required `week` choice and one response per exercise. Week 1 has two Daily Diffs, so the member submits two responses with different `exercise_id` values. The organizer marks the workbook and routes private links to exactly two peer reviewers after Thursday's deadline.

| Field | Type | Workbook destination |
|---|---|---|
| `member_id` | prefilled short answer | `Submissions!member_id` (organizer verifies) |
| `track` | prefilled choice: `TypeScript` / `.NET` | routing and parity audit |
| `week` | required choice `1`?`8` | selects `Submissions!wN` and `Activity!posted_wN` |
| `exercise_id` | required choice/short answer (for example `002`, `003`, `design`, `incident-06`, `capstone`) | distinguishes multiple exercises in one week; organizer checks it against the brief |
| `findings` | required paragraph for Daily Diff/troubleshooting exercises; one finding per block with file/line, what, why, and fix | organizer/senior scoring input; never a self-score |
| `repo_link` | required URL for Daily Diff/troubleshooting exercises | private repository with the member's fix and tests; never a public fork |
| `postmortem_link` | required URL for `incident-06` only | separate private postmortem document; organizer checks it against `templates/postmortem.md` |
| `design_link` | required URL for design/capstone exercises | private Google Doc; use instead of `repo_link` for design-only weeks |
| `review_minutes` | required number | timing evidence; not a score |
| `consent_claude` | prefilled from `Members!claude_allowed` or required Yes/No confirmation | gate before any anonymised first-pass score |

Use Google Forms section routing so the required evidence matches `exercise_id`: Daily Diff/troubleshooting requires `findings` + `repo_link`; `incident-06` additionally requires `postmortem_link`; design/capstone requires `design_link`. Do not collect score, caught, missed, false-alarm, or explanation points from members. The organizer records `Y` in `Submissions!wN` only after the evidence links are accessible and the response meets the week's submission contract. Record group participation separately as `Y` in `Activity!posted_wN`.

## Mistake-log form (weeks 0?8)

Reuse the categories in `cohort/templates/mistake-log.md`; do not add free-form categories.

| Field | Type | Workbook destination |
|---|---|---|
| `member_id` | prefilled short answer | `Mistakes!member_id` |
| `week` | required choice `0`?`8` | `Mistakes!week` |
| `category` | required choice: `security`, `data`, `design`, `testing`, `debugging`, `performance`, `tooling`, `communication` | `Mistakes!category` |
| `what I missed` | required paragraph | `Mistakes!what I missed` |
| `why` | required paragraph | `Mistakes!why` |
| `what I will do next time` | required paragraph | `Mistakes!what I will do next time` |

Members submit after the Saturday discussion has happened. The organizer copies each row into the private workbook; do not publish the entries with names or emails.

## Feedback and retro form (week 8)

The existing `cohort/retro-form.md` is the copy source. Add a prefilled `member_id` and keep the seven weekly pairs separate.

| Field | Type | Workbook destination |
|---|---|---|
| `member_id` | prefilled short answer | identifies the member for private aggregation |
| `useful_w1` ? `useful_w7` | required scale `1`?`5` | `Usefulness!useful_w1` ? `useful_w7` |
| `hard_w1` ? `hard_w7` | required scale `1`?`5` | `Usefulness!hard_w1` ? `Usefulness!hard_w7` |
| `build_first` | required choice plus `Other` | decision evidence; not a workbook score column |
| `work_use` | optional paragraph | anonymised evidence for the decision doc |
| `cut_or_shorten` | optional paragraph | roadmap evidence |
| `recommend` | required scale `0`?`10` | decision evidence |
| `quote_consent` and `quote_text` | required Yes/No, optional paragraph | use only when consent is Yes |

Do not request payment details here. Pre-sale payment references belong in the private `PreSale` sheet after the founder approves a price, handle, and deadline.

The seven usefulness columns are `Usefulness!useful_w1` through `Usefulness!useful_w7`; the seven difficulty columns are `Usefulness!hard_w1` through `Usefulness!hard_w7`.