import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from '../src/db.ts';
import { OrderStore } from '../src/store.ts';
import { createPaymentWorker } from '../src/worker.ts';
import { fakeProvider } from './fake-provider.ts';

const statusOf = (db: ReturnType<typeof createDb>, id: number) =>
  (db.prepare('SELECT status FROM orders WHERE id = ?').get(id) as { status: string }).status;

test('runOnce captures the oldest pending order and marks it paid', async () => {
  const db = createDb();
  const { provider, captures } = fakeProvider();
  const worker = createPaymentWorker(new OrderStore(db), provider);

  assert.equal(await worker.runOnce(), true);
  assert.deepEqual(captures.map((c) => c.orderId), [1]);
  assert.equal(statusOf(db, 1), 'paid');
});

test('runOnce marks the order failed when the capture fails', async () => {
  const db = createDb();
  const { provider } = fakeProvider(() => 'card_declined');
  const worker = createPaymentWorker(new OrderStore(db), provider);

  await worker.runOnce();
  assert.equal(statusOf(db, 1), 'failed');
});

test('runOnce returns false when nothing is pending', async () => {
  const db = createDb();
  db.exec(`UPDATE orders SET status = 'paid'`);
  const worker = createPaymentWorker(new OrderStore(db), fakeProvider().provider);
  assert.equal(await worker.runOnce(), false);
});
