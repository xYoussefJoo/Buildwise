# Troubleshooting rubric (0–6)

Used for the week-6 incident drill. Three items, each scored 0–2.

| Item | 0 | 1 | 2 |
|---|---|---|---|
| Root cause found | Wrong cause, or stops at a symptom ("it's slow") | Right area, but not the exact cause, or a red herring blamed alongside it | The exact cause, with the evidence that proves it (log lines, a reproduction) |
| Fix correct | No fix, or a fix that hides the symptom | Fixes the case seen, but the bug can still happen | Removes the cause, with a test that fails before the fix and passes after |
| Postmortem quality | Missing, or a story with no lessons | Timeline and cause, but vague actions | Uses `templates/postmortem.md`: impact, timeline, cause, what made it hard to find, and concrete actions with owners |

**Score** = the sum of the three items (0–6).
