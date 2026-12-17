// Tests for the exercise-spec converter. Run: node --test tools/exercise-spec/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { locate, validateKey, validateInventory, validateSpec, buildSpec, CATEGORIES, EXPECTED_EXERCISE_IDS, SPEC_SCHEMA, SPEC_VERSION, EXPLANATION_RULES } from './build.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const KEYS = path.join(ROOT, 'private/exercise-keys.mjs');

test('locate finds a unique anchor and returns 1-based lines', () => {
  const text = 'a\nconst x = 1;\nb\nc\nreturn x;\n';
  assert.deepEqual(locate(text, 'const x = 1;'), { from: 2, to: 2 });
  assert.deepEqual(locate(text, 'const x = 1;', 'return x;'), { from: 2, to: 5 });
});

test('locate refuses a missing, repeated or backwards anchor', () => {
  const text = 'x\ny\nx\n';
  assert.throws(() => locate(text, 'nope'), /not found/);
  assert.throws(() => locate(text, 'x'), /2 times/);
  assert.throws(() => locate('a\nb\n', 'b', 'a'), /end anchor/);
  assert.throws(() => locate('a\nb\nb\nc\n', 'a', 'b'), /end anchor appears 2 times/);
  assert.throws(() => locate('a\nb\n', 'a', 'a'), /end anchor must differ/);
});

test('validateKey rejects unknown categories and missing fields', () => {
  const good = {
    id: 'x', kind: 'daily-diff', track: 'ts', level: 'junior', title: 't', expectedMinutes: [10, 15],
    source: { repo: '.', base: 'b', head: 'h' }, bugs: [{ id: 'b', title: 't', category: 'security', file: 'f', start: 's', why: 'w', fix: 'f' }],
  };
  assert.doesNotThrow(() => validateKey(good));
  assert.throws(() => validateKey({ ...good, bugs: [{ ...good.bugs[0], category: 'correctness' }] }), /category/);
  assert.throws(() => validateKey({ ...good, track: 'python' }), /track/);
  assert.throws(() => validateKey({ ...good, bugs: [] }), /bug/);
  assert.throws(() => validateKey({ ...good, expectedMinutes: [15, 10] }), /ordered/);
  assert.throws(() => validateKey({ ...good, bugs: [{ ...good.bugs[0], alsoAccept: ['security'] }] }), /repeats primary/);
  assert.equal(CATEGORIES.length, 8);
});

test('spec schema and review metadata are versioned and validated', () => {
  const spec = {
    id: 'dd-test',
    kind: 'daily-diff',
    track: 'ts',
    level: 'junior',
    title: 'Synthetic exercise',
    schema: SPEC_SCHEMA,
    version: SPEC_VERSION,
    expectedMinutes: [10, 15],
    source: { repo: '.', base: 'base', head: 'head' },
    review: { scoring: 'deterministic-catch-plus-explanation', expectedMinutes: [10, 15], explanationRules: EXPLANATION_RULES },
    files: [{ path: 'src/app.ts', head: 'const x = 1;', base: 'const x = 0;' }],
    diff: '@@ synthetic',
    bugs: [{ id: 'b1', title: 'Synthetic bug', category: 'security', file: 'src/app.ts', start: 'const x = 1;', why: 'why', fix: 'fix', lines: { from: 1, to: 1 }, explanationRules: EXPLANATION_RULES }],
    notBugs: [],
  };
  assert.equal(validateSpec(spec), true);
  assert.throws(() => validateSpec({ ...spec, version: SPEC_VERSION + 1 }), /unsupported spec version/);
  assert.throws(() => validateSpec({ ...spec, review: { ...spec.review, explanationRules: { ...EXPLANATION_RULES, 2: 'invented' } } }), /explanation rules/);
  assert.throws(() => validateSpec({ ...spec, files: [] }), /files are required/);
  assert.throws(() => validateSpec({ ...spec, bugs: [{ ...spec.bugs[0], lines: { from: 0, to: 0 } }] }), /lines is invalid/);
  assert.throws(() => validateSpec({ ...spec, bugs: [spec.bugs[0], { ...spec.bugs[0] }] }), /duplicate bug id/);
});

test('every existing exercise builds into a spec whose anchors resolve', { skip: !existsSync(KEYS) && 'private keys not on this machine' }, async () => {
  const { KEYS: keys } = await import(pathToFileURL(KEYS).href);
  assert.doesNotThrow(() => validateInventory(keys));
  assert.deepEqual([...new Set(keys.map((k) => k.id))].sort(), [...EXPECTED_EXERCISE_IDS].sort());
  for (const key of keys) {
    const spec = buildSpec(key, ROOT);
    assert.equal(spec.schema, SPEC_SCHEMA);
    assert.equal(spec.version, SPEC_VERSION);
    assert.deepEqual(spec.review.explanationRules, EXPLANATION_RULES);
    for (const b of spec.bugs) assert.ok(b.lines.from >= 1 && b.lines.to >= b.lines.from, `${key.id}/${b.id} lines`);
    if (key.kind !== 'incident') {
      assert.equal(spec.bugs.length, 3, `${key.id} has 3 planted bugs`);
      assert.ok(spec.diff.includes('@@'), `${key.id} has a diff`);
    }
    assert.ok(spec.files.length > 0 && spec.files.every((f) => !/node_modules|\/(bin|obj)\/|package-lock/.test(f.path)), `${key.id} files`);
  }
});
