import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const contracts = fs.readFileSync(path.join(ROOT, 'docs/mvp/api-contracts.md'), 'utf8');
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/mvp/BUILDWISE-MVP-CONTENT-CATALOG.json'), 'utf8'));
const browserFlow = fs.readFileSync(path.join(ROOT, 'tools/browser-qa/flow.template.js'), 'utf8');
const browserRunner = fs.readFileSync(path.join(ROOT, 'tools/browser-qa/run-bw15.ps1'), 'utf8');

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

test('published Code Review catalog contract exposes both modules in stable order', () => {
  const start = contracts.indexOf('## BW-019–021 catalog and module registry contract');
  assert.ok(start >= 0, 'running API contract must include the BW-019–021 module registry section');
  const end = contracts.indexOf('\n## ', start + 1);
  const registry = contracts.slice(start, end < 0 ? undefined : end);
  const cleanCode = registry.indexOf('`clean-code`');
  const legacyReview = registry.indexOf('`how-senior-engineers-review-code`');
  assert.ok(cleanCode >= 0, 'registry contract must document the Clean Code module');
  assert.ok(legacyReview > cleanCode, 'registry contract must document ordinal module ordering');
  assert.match(registry, /Clean Code: Order Discounts/i);
  assert.match(registry, /How Senior Engineers Review Code/i);
  assert.match(registry.slice(cleanCode, legacyReview), /published/i);
});

test('module detail contract rejects unknown and unpublished slugs and versions safely', () => {
  const runningContract = contracts.slice(contracts.indexOf('These working IDs describe the synthetic backend.'));
  assert.ok(
    /unknown[^.\n]*(?:slug|version)[^.\n]*(?:404|unavailable)/i.test(runningContract),
    'running contract must make unknown module slugs/versions unavailable',
  );
  assert.ok(
    /unpublished[^.\n]*(?:404|unavailable|inaccessible)/i.test(runningContract),
    'running contract must keep unpublished modules inaccessible',
  );
});

test('signup and password login expose the agreed safe cookie contract', () => {
  const start = contracts.indexOf('## Signup and password authentication contract');
  assert.ok(start >= 0, 'API contract must document signup and password login');
  const end = contracts.indexOf('\n## ', start + 1);
  const section = contracts.slice(start, end < 0 ? undefined : end);
  assert.match(section, /`POST \/api\/v1\/auth\/signup`/);
  assert.match(section, /`POST \/api\/v1\/auth\/login`/);
  assert.match(section, /`GET \/api\/v1\/me`/);
  assert.match(section, /`POST \/api\/v1\/auth\/logout`/);
  assert.match(section, /email.*password/i);
  assert.match(section, /201/);
  assert.match(section, /409 `account_unavailable`/);
  assert.match(section, /401 `invalid_credentials`/);
  assert.match(section, /429 `rate_limited`/);
  assert.match(section, /HttpOnly/i);
  assert.match(section, /never.*session.?id/i);
  assert.match(section, /legacy.*(?:reserved|collision|account)/i);
  assert.match(section, /test.link.*(?:disabled|fixture)/i);
});

test('course choice contract starts at Courses and keeps preferences optional', () => {
  const start = contracts.indexOf('## Course choice after signup');
  assert.ok(start >= 0, 'API/learner contract must describe the post-signup course choice');
  const end = contracts.indexOf('\n## ', start + 1);
  const section = contracts.slice(start, end < 0 ? undefined : end);
  assert.match(section, /How Senior Engineers Review Code/);
  assert.match(section, /Clean Code/);
  assert.match(section, /\/app\/roadmap/);
  assert.match(section, /switch/);
  assert.match(section, /optional.*(?:preference|placement|consent)/i);
  assert.match(section, /progress.*(?:member|version)/i);
});

test('fresh-account browser QA uses password signup without a test-link fixture', () => {
  assert.match(browserFlow, /\/sign-up/);
  assert.match(browserFlow, /auth\/signup/);
  assert.match(browserFlow, /auth\/login/);
  assert.match(browserFlow, /request-link/);
  assert.match(browserFlow, /legacy invite endpoint should be disabled/i);
  assert.doesNotMatch(browserFlow, /@@(?:OWNER|OTHER)_TOKEN@@|magic-token/);
  assert.doesNotMatch(browserRunner, /^\s*\$env:BUILDWISE_TEST_(?:INVITES|LINK_SINK|ADMINS|REVIEWERS)\s*=/m);
  assert.match(browserRunner, /BUILDWISE_WEB_ORIGIN/);
});

