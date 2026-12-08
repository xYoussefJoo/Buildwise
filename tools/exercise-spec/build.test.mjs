// Tests for the exercise-spec converter. Run: node --test tools/exercise-spec/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { locate, validateKey, buildSpec, CATEGORIES } from './build.mjs';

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
});

test('validateKey rejects unknown categories and missing fields', () => {
  const good = {
    id: 'x', kind: 'daily-diff', track: 'ts', level: 'junior', title: 't', expectedMinutes: [10, 15],
    source: { repo: '.', head: 'h' }, bugs: [{ id: 'b', title: 't', category: 'security', file: 'f', start: 's', why: 'w', fix: 'f' }],
  };
  assert.doesNotThrow(() => validateKey(good));
  assert.throws(() => validateKey({ ...good, bugs: [{ ...good.bugs[0], category: 'correctness' }] }), /category/);
  assert.throws(() => validateKey({ ...good, track: 'python' }), /track/);
  assert.throws(() => validateKey({ ...good, bugs: [] }), /bug/);
  assert.equal(CATEGORIES.length, 8);
});

test('every existing exercise builds into a spec whose anchors resolve', { skip: !existsSync(KEYS) && 'private keys not on this machine' }, async () => {
  const { KEYS: keys } = await import(pathToFileURL(KEYS).href);
  assert.ok(keys.length >= 11, 'at least 001 + 4 daily diffs + 4 placement forms + 2 incident drills');
  for (const id of ['dd-001-user-search-ts', 'pl-p1-password-reset-ts', 'pl-p2-order-history-dotnet', 'inc-06-double-booking-ts']) {
    assert.ok(keys.some((k) => k.id === id), `${id} present`);
  }
  assert.equal(new Set(keys.map((k) => k.id)).size, keys.length, 'ids are unique');
  for (const key of keys) {
    const spec = buildSpec(key, ROOT);
    for (const b of spec.bugs) assert.ok(b.lines.from >= 1 && b.lines.to >= b.lines.from, `${key.id}/${b.id} lines`);
    if (key.kind !== 'incident') {
      assert.equal(spec.bugs.length, 3, `${key.id} has 3 planted bugs`);
      assert.ok(spec.diff.includes('@@'), `${key.id} has a diff`);
    }
    assert.ok(spec.files.length > 0 && spec.files.every((f) => !/node_modules|\/(bin|obj)\/|package-lock/.test(f.path)), `${key.id} files`);
  }
});
