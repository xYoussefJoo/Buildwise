# Design rubric (0–10)

Used for the data, choosing-tools, system-design and capstone weeks, and the design question in placement. Five items, each scored 0–2.

| Item | 0 | 1 | 2 |
|---|---|---|---|
| Requirements understood | Starts designing without saying what the system must do | Lists the main features, misses scale, users or constraints | States what it must do, for whom, at what scale, and what's out of scope |
| Choice made with a reason | Picks a technology or structure with no reason, or "because it's popular" | Gives a reason, but a generic one | Ties each main choice to a requirement ("Postgres, because orders need transactions") |
| Trade-offs named | Presents the choice as having no downside | Names a downside without weighing it | Names what the choice costs and why that's acceptable here, and what would change the decision |
| Failure modes considered | Assumes everything works | Mentions failures in general terms | Names specific failures (a service down, a slow query, double submission) and what the design does about each |
| Clearly communicated | A reviewer can't follow it | Followable with effort; a missing diagram or unclear names | A reviewer understands it in 5 minutes: diagram, short sections, consistent names |

**Score** = the sum of the five items (0–10).
