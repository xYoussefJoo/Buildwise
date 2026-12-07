import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.ts';
import { createDb } from '../src/db.ts';
import { withServer } from './helpers.ts';

const post = (url: string, body: unknown) =>
  fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('POST /login accepts the right password', async () => {
  await withServer(createApp(createDb()), async (url) => {
    const res = await post(`${url}/login`, { email: 'mariam@example.com', password: 'correct horse battery' });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { id: 1, name: 'Mariam Hassan' });
  });
});

test('POST /login rejects a wrong password', async () => {
  await withServer(createApp(createDb()), async (url) => {
    const res = await post(`${url}/login`, { email: 'mariam@example.com', password: 'wrong' });
    assert.equal(res.status, 401);
    assert.deepEqual(await res.json(), { error: 'invalid_credentials' });
  });
});
