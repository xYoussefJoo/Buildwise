import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.ts';
import { createDb } from '../src/db.ts';
import { withServer } from './helpers.ts';

test('GET /users/search returns matching users', async () => {
  await withServer(createApp(createDb()), async (url) => {
    const res = await fetch(`${url}/users/search?q=Omar`);
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.ok(Array.isArray(body.results));
    assert.equal(body.count, body.results.length);
  });
});

test('GET /users/search rejects queries shorter than 2 characters', async () => {
  await withServer(createApp(createDb()), async (url) => {
    const res = await fetch(`${url}/users/search?q=a`);

    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(), { error: 'query_too_short' });
  });
});
