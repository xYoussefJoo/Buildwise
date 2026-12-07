import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.ts';
import { createDb } from '../src/db.ts';
import { withServer } from './helpers.ts';

test('GET /users/:id returns the user with their team', async () => {
  await withServer(createApp(createDb()), async (url) => {
    const res = await fetch(`${url}/users/1`);

    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      id: 1,
      name: 'Mariam Hassan',
      email: 'mariam@example.com',
      team: 'Platform',
    });
  });
});

test('GET /users/:id returns 404 for an unknown user', async () => {
  await withServer(createApp(createDb()), async (url) => {
    const res = await fetch(`${url}/users/999`);

    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: 'not_found' });
  });
});
