# Week 2: Data

## Goal
Choose the right kind of database for a job and design data that stays correct. Most serious production bugs are data bugs: double bookings, lost money, slow pages.

## Exercise

### Part 1: Choose a database (3 short scenarios)
For each, pick a type (relational, document, key-value, or another) and a product, and give your reasons and what you give up:
1. **Messages for a chat app:** about 50,000 daily users, messages read newest-first per conversation, kept for one year.
2. **Orders and payments for an online shop:** an order and its payment must never disagree; finance runs monthly reports.
3. **A live leaderboard for a mobile game:** top 100 players, updated thousands of times a minute, fine to rebuild if lost.

### Part 2: Design the data for a clinic booking app
A clinic with 8 doctors. Patients book 20-minute slots online; reception can cancel or move bookings; doctors see their day's schedule. Write the tables (or collections), keys, the constraints that keep the data correct, and the indexes for the most common queries. Say which query each index serves.

### Part 3: Review this schema
A teammate (AI-assisted) proposed this for the same clinic. Review it like a PR: what is wrong, why it matters, how you'd fix it.

```sql
CREATE TABLE doctors (
  id INTEGER PRIMARY KEY,
  name TEXT,
  specialties TEXT            -- e.g. "cardiology,pediatrics"
);

CREATE TABLE appointments (
  id INTEGER PRIMARY KEY,
  doctor_id INTEGER,
  patient_name TEXT,
  patient_phone TEXT,
  starts_at TEXT,             -- e.g. "2027-01-20 09:20"
  price REAL,                 -- e.g. 350.50
  status TEXT                 -- "booked", "cancelled"
);

-- Most common query (doctor's day view):
-- SELECT * FROM appointments
-- WHERE doctor_id = ? AND starts_at BETWEEN ? AND ? AND status = 'booked'
-- ORDER BY starts_at;
```

## What to submit
One Google Doc with three sections (Part 1, Part 2, Part 3), link posted in the `#week-02` thread.

## Time budget
About 3–4 hours: about 45 minutes for Part 1, 2 hours for Part 2, 45 minutes for Part 3.

## How it's scored
`rubrics/design.md` (0–10) for the whole doc. Full marks need a reason and a trade-off for each choice, and constraints that make bad data impossible, not just unlikely.

## Mistake log
After Saturday's call, log what you missed with `templates/mistake-log.md`.

## Due
Submission: Thursday Jan 21. Peer reviews: Friday Jan 22. Call: Saturday Jan 23. Mistake log: Sunday Jan 24.
