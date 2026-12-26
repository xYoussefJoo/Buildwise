import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const contracts = fs.readFileSync(path.join(ROOT, 'docs/mvp/api-contracts.md'), 'utf8');
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/mvp/BUILDWISE-MVP-CONTENT-CATALOG.json'), 'utf8'));

test('all documented API routes use the versioned prefix', () => {
  const routes = [...contracts.matchAll(/`(?:GET|POST|PUT|PATCH|DELETE) ([^`]+)`/g)].map((m) => m[1]);
  assert.ok(routes.length > 20, `expected endpoint map, found ${routes.length}`);
  assert.ok(routes.every((route) => route.startsWith('/api/v1/')), routes.filter((route) => !route.startsWith('/api/v1/')));
});

test('catalog source references resolve uniquely and excluded cohort specs stay excluded', async () => {
  const { KEYS } = await import(pathToFileURL(path.join(ROOT, 'private/exercise-keys.mjs')).href);
  const ids = new Set(KEYS.map((key) => key.id));
  const refs = catalog.exerciseInstances.map((item) => item.sourceSpecId).filter(Boolean);
  assert.equal(new Set(refs).size, refs.length);
  assert.ok(refs.every((id) => ids.has(id)), refs.filter((id) => !ids.has(id)));
  const excluded = new Set(catalog.excludedSpecIds);
  assert.ok([...excluded].every((id) => ids.has(id)));
  assert.ok(refs.every((id) => !excluded.has(id)));
});

test('learner projection contract names private fields as forbidden', () => {
  for (const field of ['bugs', 'answer', 'member email', 'source refs', 'cohort placement IDs']) {
    assert.match(contracts, new RegExp(field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
  }
});

