// Consistency checks for the cohort documents. Run: node --test "tools/*.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

export const SIGNUP_FIELDS = [
  'name', 'email', 'phone_instapay', 'angle', 'years', 'can_build_small_web_app',
  'stack', 'goal', 'commit_3_4h', 'consent_reuse', 'consent_named', 'consent_claude',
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
