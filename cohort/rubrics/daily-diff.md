# Daily Diff scoring

Each Daily Diff has a private answer key listing its planted bugs, what earns full or half credit, and "not bugs" that look suspicious.

| Measure | How it's counted |
|---|---|
| Caught | Planted bugs found with at least half credit |
| Missed | Planted bugs minus caught |
| False alarms | Items from the answer key's "not bugs" list reported as bugs |
| Minutes | From opening the PR to saying "done" (self-reported) |
| Explanation | 0–2 per caught bug: 0 = vague ("this looks wrong"), 1 = says what is wrong, 2 = what + why it matters + how to fix it |

**Half credit** = the right line and the right kind of problem, but no impact or fix. **Full credit** = what is wrong, why it matters, and a fix (with a test, where the brief asks for one).

Fair comments that are neither bugs nor false alarms (readability, naming) are welcome and not counted.
