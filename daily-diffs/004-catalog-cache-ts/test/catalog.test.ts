import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.ts';
import { createDb } from '../src/db.ts';
import { withServer } from './helpers.ts';

const asStore = (id: number, init: RequestInit = {}) => ({ ...init, headers: { 'content-type': 'application/json', 'x-store-id': String(id) } });

test('GET /products lists only my store', async () => {
  await withServer(createApp(createDb()), async (url) => {
    const body = await (await fetch(`${url}/products`, asStore(2))).json();
    assert.deepEqual(body.products.map((p: { name: string }) => p.name), ['USB-C Hub', 'Mechanical Keyboard', '27" Monitor']);
  });
});

test("PUT /products/:id/price cannot change another store's product", async () => {
  await withServer(createApp(createDb()), async (url) => {
    const res = await fetch(`${url}/products/4/price`, asStore(1, { method: 'PUT', body: JSON.stringify({ priceCents: 1 }) }));
    assert.equal(res.status, 404);
  });
});

test('PUT /products/:id/price updates my product', async () => {
  await withServer(createApp(createDb()), async (url) => {
    await fetch(`${url}/products/1/price`, asStore(1, { method: 'PUT', body: JSON.stringify({ priceCents: 40000 }) }));
    const body = await (await fetch(`${url}/products`, asStore(1))).json();
    assert.equal(body.products[0].price_cents, 40000);
  });
});
