// Consistency checks for the cohort documents. Run: node --test "tools/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

export const SIGNUP_FIELDS = [
  'name', 'email', 'phone_instapay', 'angle', 'years', 'can_build_small_web_app',
  'track', 'stack', 'goal', 'commit_3_4h', 'heard_from', 'consent_reuse', 'consent_named', 'consent_claude',
];
export const CONSENT_TEXT = [
  'I agree that my anonymised submissions and mistake logs may be reused as Buildwise content.',
  'I agree to be featured by name as a "best submission".',
  'I agree that my work may be sent to Claude, anonymised, for a first-pass score. If I decline, a person scores it by hand.',
];

test('sign-up form lists every field exactly once', () => {
  const form = read('cohort/sign-up-form.md');
  for (const f of SIGNUP_FIELDS) {
    const hits = form.match(new RegExp(`^### \`${f}\``, 'gm')) ?? [];
    assert.equal(hits.length, 1, `field ${f}`);
  }
});

test('sign-up form has the three consent items word for word', () => {
  const form = read('cohort/sign-up-form.md');
  for (const c of CONSENT_TEXT) assert.ok(form.includes(c), c);
  assert.match(form, /### `consent_reuse`[\s\S]*?Required/);
});

test('senior ask names hours, unpaid, credit and the reply deadline', () => {
  const ask = read('cohort/messages/ask-seniors.md');
  for (const s of ['2–3 hours', 'unpaid', 'credited by name', '2026-12-12']) assert.ok(ask.includes(s), s);
});

test('recruitment copy promises no certificate', () => {
  assert.ok(existsSync(new URL('../cohort/messages/recruit.md', import.meta.url)));
  const copy = read('cohort/messages/recruit.md').split(/\r?\n/).filter((l) => l.startsWith('>')).join('\n');
  assert.ok(copy.length > 200, 'recruit.md has quoted copy');
  assert.doesNotMatch(copy, /certificate|شهادة/i);
});


test('recruitment copy does not use superseded interview-first routing', () => {
  const copy = read('cohort/messages/recruit.md');
  assert.doesNotMatch(copy, /interviewees first|angle the interviews picked/i);
  assert.match(copy, /personal network/);
});

test('form specifications map private responses to workbook fields', () => {
  const forms = read('cohort/forms/README.md');
  assert.ok(forms.includes('Placement!w0_caught') && forms.includes('Placement!w8_caught'));
  assert.ok(forms.includes('Submissions!wN') && forms.includes('Activity!posted_wN'));
  assert.ok(forms.includes('Mistakes!what I missed') && forms.includes('Mistakes!what I will do next time'));
  assert.ok(forms.includes('Usefulness!useful_w1') && forms.includes('Usefulness!hard_w7'));
  assert.match(forms, /no live URLs/i);
});

test('submission forms collect findings and evidence, never participant scores', () => {
  const forms = read('cohort/forms/README.md');
  for (const field of ['findings', 'exercise_id', 'repo_link', 'postmortem_link', 'design_link', 'consent_claude']) {
    assert.ok(forms.includes('| ' + String.fromCharCode(96) + field + String.fromCharCode(96) + ' |'), field);
  }
  assert.match(forms, /Week 1 has two Daily Diffs/);
  assert.match(forms, /Do not collect score, caught, missed, false-alarm, or explanation points/);
  assert.doesNotMatch(forms, /caught_points|design_points/);
});


export const CATEGORIES = ['security', 'data', 'design', 'testing', 'debugging', 'performance', 'tooling', 'communication'];
export const BRIEF_SECTIONS = ['Goal', 'Exercise', 'What to submit', 'Time budget', "How it's scored", 'Mistake log', 'Due'];
const headings = (md) => [...md.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());

test('design rubric has the five items, each scored 0-2', () => {
  const r = read('cohort/rubrics/design.md');
  for (const item of ['Requirements understood', 'Choice made with a reason', 'Trade-offs named', 'Failure modes considered', 'Clearly communicated']) {
    assert.ok(r.includes(`| ${item} |`), item);
  }
  assert.match(r, /0–10/);
});

test('troubleshooting and Daily Diff rubrics have their items', () => {
  const t = read('cohort/rubrics/troubleshooting.md');
  for (const item of ['Root cause found', 'Fix correct', 'Postmortem quality']) assert.ok(t.includes(`| ${item} |`), item);
  const d = read('cohort/rubrics/daily-diff.md');
  for (const item of ['Caught', 'Missed', 'False alarms', 'Minutes', 'Explanation']) assert.ok(d.includes(`| ${item} |`), item);
});

test('mistake log uses exactly the fixed categories', () => {
  const m = read('cohort/templates/mistake-log.md');
  const line = m.match(/^Categories: (.+)$/m);
  assert.ok(line, 'Categories: line');
  assert.deepEqual(line[1].split(',').map((s) => s.trim().replace(/`/g, '')), CATEGORIES);
});

test('brief template has the seven sections in order', () => {
  assert.deepEqual(headings(read('cohort/templates/brief.md')), BRIEF_SECTIONS);
});

test('handbook has the calendar, rhythm, audit rule and consent', () => {
  const h = read('cohort/README.md');
  for (const s of ['2027-01-04', 'Jan 11', 'Feb 8', 'Mar 1', 'after iftar', 'audit', 'two weeks in a row', 'Arabic', 'English', 'deleted after the cohort']) {
    assert.ok(h.includes(s), s);
  }
});

test('decision-record and postmortem templates exist', () => {
  assert.ok(existsSync(new URL('../cohort/templates/decision-record.md', import.meta.url)));
  assert.ok(existsSync(new URL('../cohort/templates/postmortem.md', import.meta.url)));
});

const WEEKS = {
  0: 'week-00-placement', 1: 'week-01-judging-code', 2: 'week-02-data', 3: 'week-03-choosing-tools',
  4: 'week-04-system-design-1', 5: 'week-05-system-design-2', 6: 'week-06-troubleshooting',
  7: 'week-07-capstone', 8: 'week-08-final',
};
const briefPath = (w) => `cohort/${WEEKS[w]}/brief.md`;
const exists = (p) => existsSync(new URL(`../${p}`, import.meta.url));

for (const w of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
  test(`week ${w} brief follows the template and the time budget`, { skip: !exists(briefPath(w)) && w === 6 ? 'week 6 waits for the code track (Task 9)' : false }, () => {
    const b = read(briefPath(w));
    assert.deepEqual(headings(b), BRIEF_SECTIONS);
    if (w >= 1 && w <= 4) assert.match(b, /3–4 hours/);
    if (w >= 5 && w <= 7) assert.match(b, /2–3 hours/);
    if (w >= 5) assert.match(b, /after iftar/);
    assert.doesNotMatch(b, /model answer|answer key|planted/i, 'no answers in a public brief');
  });
}

for (const w of [2, 3, 4, 5]) {
  test(`week ${w} model answer is private and marked`, () => {
    const p = new URL(`../private/cohort/week-0${w}/model-answer.md`, import.meta.url);
    assert.ok(existsSync(p), 'exists');
    assert.match(readFileSync(p, 'utf8').split(/\r?\n/)[0], /BUILDWISE-PRIVATE/);
  });
}

test('retro form asks usefulness and difficulty separately for weeks 1-7', () => {
  const r = read('cohort/retro-form.md');
  assert.ok(r.includes('How useful was this week? (1–5)'), 'usefulness question');
  assert.ok(r.includes('How hard was this week? (1–5)'), 'difficulty question');
  for (const stage of ['Judging code', 'Data', 'Choosing tools', 'System design I', 'System design II', 'Troubleshooting', 'Capstone']) assert.ok(r.includes(stage), stage);
  assert.ok(r.includes('What should the app build first?'), 'build-first question');
});

test('pre-sale message asks for a real InstaPay payment with a reference', () => {
  const m = read('cohort/messages/presale.md');
  for (const s of ['InstaPay', 'payment reference', '6 months']) assert.ok(m.includes(s), s);
});

test('runbook covers consent, audit, placement access, recordings and the group', () => {
  const r = read('docs/cohort-runbook.md');
  for (const s of [
    'claude_allowed', 'two weeks in a row', 'Audit', 'P1', 'P2', 'only their assigned repo',
    'the other repo', 'Delete the call recordings', '2027-03-09', 'decision-doc.md',
    '#announcements', '#free-topic', '#mistakes', 'live-call',
  ]) assert.ok(r.includes(s), s);
});


test('runbook separates recruitment readiness from cohort launch readiness', () => {
  const r = read('docs/cohort-runbook.md');
  assert.match(r, /### Recruitment readiness[\s\S]*### Cohort launch readiness/);
  assert.match(r, /Recruitment copy/);
  assert.match(r, /Launch blockers/);
  assert.match(r, /consent_claude/);
});
test('decision template has the bars split by Ramadan, the override check and the missed-bar actions', () => {
  const d = read('cohort/templates/decision-doc.md');
  assert.doesNotMatch(d.split(/\r?\n/)[0], /BUILDWISE-PRIVATE/, 'the public template itself is not marked');
  for (const s of ['private/cohort-1-decision.md', 'Weeks 1–4', 'Weeks 5–8', 'top_stage_1', 'top_stage_2', 'override_candidate', '0.5',
    'Shorten the weeks and run cohort 2', 'Fix the exercises before building anything',
    "Test approach B's price on a landing page before building anything"]) assert.ok(d.includes(s), s);
});

test('both code tracks are named the same way everywhere', () => {
  const form = read('cohort/sign-up-form.md');
  const trackQuestion = form.slice(form.indexOf('### `track`'), form.indexOf('### `stack`'));
  assert.ok(trackQuestion.includes('TypeScript / Node') && trackQuestion.includes('C# / .NET'), 'track question offers both tracks');
  const runbook = read('docs/cohort-runbook.md');
  for (const repo of ['buildwise-p1-ts', 'buildwise-p2-ts', 'buildwise-p1-net', 'buildwise-p2-net']) {
    assert.ok(runbook.includes(repo), repo);
  }
  for (const w of [0, 1, 8]) assert.match(read(briefPath(w)), /your track/i, `week ${w} brief names the track`);
});

test('code submissions stay private: no public forks', () => {
  for (const p of ['cohort/README.md', briefPath(1), briefPath(6)]) {
    const doc = read(p);
    assert.doesNotMatch(doc, /\bfork\b/i, `${p} must not send members to a public fork`);
    assert.match(doc, /private repo/i, `${p} names a private repo`);
  }
});

test('placement answers are never discussed before week 8', () => {
  assert.ok(read('docs/cohort-runbook.md').includes('Week 0 exception'), 'runbook has the week-0 exception');
  assert.ok(read(briefPath(0)).includes("Don't discuss or share your placement diff"), 'week-0 brief asks for silence');
  assert.ok(read(briefPath(8)).includes('placement walkthrough'), 'week 8 is when placement answers are shown');
});

test('the week-7 brief is posted a week early', () => {
  assert.ok(read(briefPath(7)).includes('posted on Monday Feb 15'), 'week-7 brief says when it is posted');
  assert.ok(read('docs/cohort-runbook.md').includes('week-7 brief'), 'runbook posts it with week 6');
});

test('track options on the form match the workbook values exactly', () => {
  const form = read('cohort/sign-up-form.md');
  const q = form.slice(form.indexOf('### `track`'), form.indexOf('### `stack`'));
  const options = q.split(/\r?\n/).filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim());
  assert.deepEqual(options, ['TypeScript', '.NET']);
});

test('Daily Diff 002 states the size of the user table', () => {
  for (const t of ['ts', 'dotnet']) assert.match(read(`daily-diffs/002-csv-export-${t}/README.md`), /120,000/);
});

test('the recruiting list names places for both tracks and asks admins first', () => {
  const r = read('cohort/messages/where-to-recruit.md');
  for (const s of ['EgyptJS', '.NET', 'GDG', 'Discord', 'admin', 'heard_from']) assert.ok(r.includes(s), s);
});
