import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const doc = readFileSync(new URL('../../docs/mvp/api-contracts.md', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const section = doc.split('## BW-001 synthetic workspace')[1]?.split('\n## ')[0] ?? '';
function example(label) {
  const block = section.split(label + '\n\n```json\n')[1];
  assert.ok(block, 'Missing ' + label);
  return JSON.parse(block.split('\n```')[0]);
}
function fields(value, names) {
  assert.deepEqual(Object.keys(value).sort(), names.split(' ').sort());
}

test('BW-001 defines owner reads and distinct failure codes', () => {
  for (const path of ['attempts/{id}/content', 'me/attempts?status=draft'])
    assert.ok(doc.includes('GET /api/v1/' + path + '` | owner |'), path);
  for (const failure of ['401 unauthenticated', '403 forbidden', '404 not_found',
    '409 content_unavailable', '400 invalid_request'])
    assert.ok(section.includes(failure), failure);
});

test('content and discovery share a synthetic pin and expose only allowed fields', () => {
  const content = example('Content response');
  fields(content, 'stableId version type track level moduleSlug title brief files estimatedMinutes status');
  assert.deepEqual([content.stableId, content.version, content.type], ['sample', 1, 'dailyDiff']);
  assert.ok(content.files.length);
  for (const file of content.files) fields(file, 'path language diff');
  assert.equal(content.files.find(file => file.path === 'b.ts').diff.split('\n').length, 3);
  const page = example('Draft response');
  fields(page, 'items nextCursor hasMore');
  assert.equal(page.items.length, 1);
  const draft = page.items[0];
  fields(draft, 'id contentStableId contentVersion kind status startedAt');
  assert.deepEqual([draft.contentStableId, draft.contentVersion, draft.kind, draft.status],
    [content.stableId, content.version, 'DailyDiff', 'draft']);
  assert.match(draft.id, /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
});

test('no owned drafts returns a terminal empty page', () => {
  assert.deepEqual(example('Empty response'), { items: [], nextCursor: null, hasMore: false });
});
