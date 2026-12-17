// Builds exercise specs: one JSON file per exercise that the web app can load.
//
// Input:  private/exercise-keys.mjs, the answer keys (bugs, anchors, why/fix/test). Private.
// Output: private/exercise-specs/<id>.json, keys + code read from git + resolved line numbers. Private.
//
// A bug is pinned to code with an anchor (a snippet that appears exactly once in the file),
// not a line number, so specs stay correct when code moves. Run:
//   node tools/exercise-spec/build.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const CATEGORIES = ['security', 'data', 'design', 'testing', 'debugging', 'performance', 'tooling', 'communication'];
export const KINDS = ['daily-diff', 'placement', 'incident'];
export const TRACKS = ['ts', 'dotnet'];
export const LEVELS = ['junior', 'mid'];
export const SPEC_SCHEMA = 'buildwise.exercise-spec';
export const SPEC_VERSION = 1;
export const EXPLANATION_RULES = Object.freeze({
  0: 'Vague or unsupported; does not identify a concrete problem.',
  1: 'States what is wrong.',
  2: 'States what is wrong, why it matters, and how to fix it.',
});

// The private key file is expected to contain this complete, reviewed inventory.
// IDs are public metadata; answer prose and anchors remain in private/.
export const EXPECTED_EXERCISE_IDS = Object.freeze([
  'dd-001-user-search-ts',
  'dd-002-csv-export-ts', 'dd-002-csv-export-dotnet',
  'dd-003-login-rate-limit-ts', 'dd-003-login-rate-limit-dotnet',
  'dd-004-catalog-cache-ts', 'dd-004-catalog-cache-dotnet',
  'dd-005-payment-retries-ts', 'dd-005-payment-retries-dotnet',
  'pl-p1-password-reset-ts', 'pl-p1-password-reset-dotnet',
  'pl-p2-order-history-ts', 'pl-p2-order-history-dotnet',
  'inc-06-double-booking-ts', 'inc-06-double-booking-dotnet',
]);

const SKIP = /(^|\/)(node_modules|bin|obj|Properties)\/|package-lock\.json$|appsettings[^/]*\.json$|\.gitignore$/;

/** Lines (1-based) spanned by `start` and an optional `end` anchor; each must occur exactly once. */
export function locate(text, start, end) {
  const count = (needle) => {
    let total = 0;
    for (let at = text.indexOf(needle); at !== -1; at = text.indexOf(needle, at + 1)) total++;
    return total;
  };
  const find = (needle, from = 0, label = 'start') => {
    const at = text.indexOf(needle, from);
    if (at === -1) throw new Error(`${label} anchor not found: ${needle}`);
    const occurrences = count(needle);
    if (occurrences !== 1) throw new Error(`${label} anchor appears ${occurrences} times: ${needle}`);
    return at;
  };
  const lineOf = (offset) => text.slice(0, offset).split('\n').length;
  if (typeof start !== 'string' || start.length === 0) throw new Error('start anchor must be a non-empty string');
  const s = find(start);
  if (end === undefined) return { from: lineOf(s), to: lineOf(s + start.length - 1) };
  if (typeof end !== 'string' || end.length === 0) throw new Error('end anchor must be a non-empty string');
  if (end === start) throw new Error('end anchor must differ from start anchor');
  const e = find(end, s, 'end');
  if (e < s + start.length) throw new Error(`end anchor is before start: ${end}`);
  return { from: lineOf(s), to: lineOf(e + end.length - 1) };
}

export function validateKey(key) {
  const need = (cond, msg) => { if (!cond) throw new Error(`${key.id ?? '?'}: ${msg}`); };
  for (const f of ['id', 'kind', 'track', 'level', 'title', 'source']) need(key[f], `missing ${f}`);
  need(KINDS.includes(key.kind), `kind must be one of ${KINDS}`);
  need(TRACKS.includes(key.track), `track must be one of ${TRACKS}`);
  need(LEVELS.includes(key.level), `level must be one of ${LEVELS}`);
  need(key.source && typeof key.source === 'object', 'source must be an object');
  need(typeof key.source.repo === 'string' && key.source.repo.trim(), 'source needs repo');
  need(typeof key.source.head === 'string' && key.source.head.trim(), 'source needs head ref');
  need(key.kind === 'incident' || (typeof key.source.base === 'string' && key.source.base.trim()), 'source needs base ref');
  need(Array.isArray(key.expectedMinutes) && key.expectedMinutes.length === 2 && key.expectedMinutes.every(Number.isInteger), 'expectedMinutes is [integer min, integer max]');
  need(key.expectedMinutes[0] > 0 && key.expectedMinutes[1] >= key.expectedMinutes[0], 'expectedMinutes must be an ordered positive range');
  if (key.source.path !== undefined) need(typeof key.source.path === 'string' && key.source.path.length > 0, 'source.path must be a non-empty string');
  if (key.source.include !== undefined) need(Array.isArray(key.source.include) && key.source.include.every((i) => typeof i === 'string' && i.length > 0), 'source.include must be non-empty strings');
  if (key.review !== undefined) need(key.review && typeof key.review === 'object' && !Array.isArray(key.review), 'review metadata must be an object');
  need(Array.isArray(key.bugs) && key.bugs.length > 0, 'at least one bug');
  const bugIds = new Set();
  const validatePinned = (item, label, requireId = false) => {
    if (requireId) {
      need(typeof item.id === 'string' && item.id.length > 0, `${label} needs id`);
      need(!bugIds.has(item.id), `duplicate bug id ${item.id}`);
      bugIds.add(item.id);
      need(typeof item.title === 'string' && item.title.length > 0, `${label} missing title`);
      need(CATEGORIES.includes(item.category), `${label} category must be one of ${CATEGORIES}`);
      need(item.alsoAccept === undefined || Array.isArray(item.alsoAccept), `${label} alsoAccept must be an array`);
      const alternatives = item.alsoAccept ?? [];
      need(new Set(alternatives).size === alternatives.length, `${label} has duplicate alsoAccept categories`);
      for (const c of alternatives) {
        need(CATEGORIES.includes(c), `${label} alsoAccept category ${c}`);
        need(c !== item.category, `${label} alsoAccept repeats primary category`);
      }
    }
    for (const f of ['file', 'start', 'why']) need(typeof item[f] === 'string' && item[f].length > 0, `${label} missing ${f}`);
    if (item.end !== undefined) need(typeof item.end === 'string' && item.end.length > 0, `${label} end anchor must be a non-empty string`);
  };
  for (const b of key.bugs) {
    validatePinned(b, `bug ${b.id ?? '?'}`, true);
    need(typeof b.fix === 'string' && b.fix.length > 0, `bug ${b.id} missing fix`);
  }
  for (const item of key.notBugs ?? []) validatePinned(item, 'notBug');
  for (const item of key.evidence ?? []) validatePinned(item, 'evidence');
  need(key.notBugs === undefined || Array.isArray(key.notBugs), 'notBugs must be an array');
  need(key.evidence === undefined || Array.isArray(key.evidence), 'evidence must be an array');
  need(key.redHerrings === undefined || (Array.isArray(key.redHerrings) && key.redHerrings.every((r) => typeof r === 'string')), 'redHerrings must be strings');
}

export function validateInventory(keys) {
  if (!Array.isArray(keys)) throw new Error('exercise inventory must be an array');
  const ids = keys.map((key) => key.id);
  if (new Set(ids).size !== ids.length) throw new Error('exercise IDs must be unique');
  const expected = [...EXPECTED_EXERCISE_IDS].sort();
  const actual = [...ids].sort();
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`exercise inventory mismatch: expected ${expected.length} IDs, got ${actual.length}`);
  }
  for (const key of keys) validateKey(key);
}

export function validateSpec(spec) {
  if (!spec || spec.schema !== SPEC_SCHEMA) throw new Error(`schema must be ${SPEC_SCHEMA}`);
  if (spec.version !== SPEC_VERSION) throw new Error(`unsupported spec version: ${spec.version}`);
  const need = (condition, message) => { if (!condition) throw new Error(`invalid exercise spec: ${message}`); };
  need(typeof spec.id === 'string' && spec.id.length > 0, 'id is required');
  need(KINDS.includes(spec.kind), `kind must be one of ${KINDS}`);
  need(TRACKS.includes(spec.track), `track must be one of ${TRACKS}`);
  need(LEVELS.includes(spec.level), `level must be one of ${LEVELS}`);
  need(typeof spec.title === 'string' && spec.title.length > 0, 'title is required');
  need(Array.isArray(spec.expectedMinutes) && spec.expectedMinutes.length === 2 && spec.expectedMinutes.every(Number.isInteger), 'expectedMinutes must be [integer min, integer max]');
  need(spec.expectedMinutes[0] > 0 && spec.expectedMinutes[1] >= spec.expectedMinutes[0], 'expectedMinutes must be ordered and positive');
  need(spec.source && typeof spec.source === 'object' && typeof spec.source.repo === 'string' && spec.source.repo.length > 0, 'source.repo is required');
  need(typeof spec.source.head === 'string' && spec.source.head.length > 0, 'source.head is required');
  need(spec.kind === 'incident' || (typeof spec.source.base === 'string' && spec.source.base.length > 0), 'source.base is required for non-incidents');
  need(spec.review && spec.review.scoring === 'deterministic-catch-plus-explanation', 'review metadata is missing');
  need(JSON.stringify(spec.review.explanationRules) === JSON.stringify(EXPLANATION_RULES), 'review explanation rules do not match the rubric');
  need(JSON.stringify(spec.review.expectedMinutes) === JSON.stringify(spec.expectedMinutes), 'review expectedMinutes do not match the spec');
  need(Array.isArray(spec.files) && spec.files.length > 0, 'files are required');
  for (const [index, file] of spec.files.entries()) {
    need(file && typeof file.path === 'string' && file.path.length > 0, `files[${index}].path is required`);
    need(typeof file.head === 'string', `files[${index}].head is required`);
    if (spec.source.base !== undefined) need(file.base === null || typeof file.base === 'string', `files[${index}].base is required`);
  }
  need(Array.isArray(spec.bugs) && spec.bugs.length > 0, 'bugs are required');
  const validatePinned = (item, label, bug = false) => {
    need(item && typeof item === 'object', `${label} must be an object`);
    for (const field of ['file', 'start', 'why']) need(typeof item[field] === 'string' && item[field].length > 0, `${label}.${field} is required`);
    need(item.lines && Number.isInteger(item.lines.from) && Number.isInteger(item.lines.to) && item.lines.from > 0 && item.lines.to >= item.lines.from, `${label}.lines is invalid`);
    if (bug) {
      for (const field of ['id', 'title', 'fix']) need(typeof item[field] === 'string' && item[field].length > 0, `${label}.${field} is required`);
      need(CATEGORIES.includes(item.category), `${label}.category is invalid`);
      need(JSON.stringify(item.explanationRules) === JSON.stringify(EXPLANATION_RULES), `${label}.explanationRules are invalid`);
    }
  };
  const bugIds = new Set();
  for (const [index, bug] of spec.bugs.entries()) {
    validatePinned(bug, `bugs[${index}]`, true);
    need(!bugIds.has(bug.id), `duplicate bug id ${bug.id}`);
    bugIds.add(bug.id);
  }
  need(Array.isArray(spec.notBugs), 'notBugs must be an array');
  spec.notBugs.forEach((item, index) => validatePinned(item, `notBugs[${index}]`));
  if (spec.evidence !== undefined) {
    need(Array.isArray(spec.evidence), 'evidence must be an array');
    spec.evidence.forEach((item, index) => validatePinned(item, `evidence[${index}]`));
  }
  if (spec.redHerrings !== undefined) need(Array.isArray(spec.redHerrings) && spec.redHerrings.every((item) => typeof item === 'string'), 'redHerrings must be strings');
  need(spec.kind === 'incident' ? spec.diff === null : typeof spec.diff === 'string', 'diff is incomplete');
  return true;
}

const git = (repo, ...args) =>
  execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });

/** Reads the exercise's code from git and resolves every anchor. */
export function buildSpec(key, root) {
  validateKey(key);
  const repo = path.resolve(root, key.source.repo);
  const prefix = key.source.path ? `${key.source.path}/` : '';
  const { head, base } = key.source;
  const show = (ref, file) => git(repo, 'show', `${ref}:${prefix}${file}`).replace(/\r\n/g, '\n');
  const rel = (p) => p.slice(prefix.length);

  const paths = base
    ? git(repo, 'diff', '--name-only', base, head, '--', prefix || '.').split('\n').filter(Boolean)
    : git(repo, 'ls-tree', '-r', '--name-only', head, '--', prefix || '.').split('\n').filter(Boolean);
  const include = key.source.include; // optional: only these sub-folders (relative to path)
  const files = paths.filter((p) => !SKIP.test(p) && (!include || include.some((i) => rel(p).startsWith(i)))).map((p) => {
    const file = rel(p);
    const headText = (() => { try { return show(head, file); } catch { return null; } })();
    const baseText = base ? (() => { try { return show(base, file); } catch { return null; } })() : undefined;
    return { path: file, head: headText, ...(base ? { base: baseText } : {}) };
  });

  const pin = (item) => ({ ...item, lines: locate(show(head, item.file), item.start, item.end), ...(item.id ? { explanationRules: EXPLANATION_RULES } : {}) });
  const spec = {
    schema: SPEC_SCHEMA,
    version: SPEC_VERSION,
    id: key.id,
    kind: key.kind,
    track: key.track,
    level: key.level,
    title: key.title,
    expectedMinutes: key.expectedMinutes,
    review: { scoring: 'deterministic-catch-plus-explanation', expectedMinutes: key.expectedMinutes, explanationRules: EXPLANATION_RULES },
    context: (() => { for (const f of ['README.md', 'brief.md']) { try { return show(head, f); } catch { /* next */ } } return null; })(),
    source: key.source,
    diff: base ? git(repo, 'diff', base, head, '--', prefix || '.').replace(/\r\n/g, '\n') : null,
    files,
    bugs: key.bugs.map(pin),
    notBugs: (key.notBugs ?? []).map(pin),
    ...(key.evidence ? { evidence: key.evidence.map(pin) } : {}),
    ...(key.redHerrings ? { redHerrings: key.redHerrings } : {}),
  };
  validateSpec(spec);
  return spec;
}

// CLI: build every key into private/exercise-specs/
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const keysFile = path.join(root, 'private/exercise-keys.mjs');
  if (!existsSync(keysFile)) { console.error('private/exercise-keys.mjs not found'); process.exit(2); }
  const { KEYS } = await import(pathToFileURL(keysFile).href);
  validateInventory(KEYS);
  const out = path.join(root, 'private/exercise-specs');
  mkdirSync(out, { recursive: true });
  for (const key of KEYS) {
    const spec = buildSpec(key, root);
    writeFileSync(path.join(out, `${key.id}.json`), JSON.stringify(spec, null, 2) + '\n');
    console.log(`${key.id}: ${spec.bugs.length} bugs, ${spec.files.length} files, lines ${spec.bugs.map((b) => `${b.lines.from}-${b.lines.to}`).join(' ')}`);
  }
}
