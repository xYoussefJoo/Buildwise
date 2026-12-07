import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.ts';
import { createDb } from '../src/db.ts';
import { withServer } from './helpers.ts';

const noCalendar = { reserve: async () => {} };
const book = (url: string, body: object) =>
  fetch(`${url}/appointments`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

test('POST /appointments books a free slot', async () => {
  await withServer(createApp(createDb(), noCalendar), async (url) => {
    const res = await book(url, { doctorId: 3, startsAt: '2027-02-16T10:20', patientName: 'Patient A' });
    assert.equal(res.status, 201);
  });
});

test('POST /appointments refuses a slot that is already booked', async () => {
  await withServer(createApp(createDb(), noCalendar), async (url) => {
    await book(url, { doctorId: 3, startsAt: '2027-02-16T10:20', patientName: 'Patient A' });
    const res = await book(url, { doctorId: 3, startsAt: '2027-02-16T10:20', patientName: 'Patient B' });
    assert.equal(res.status, 409);
  });
});

test('POST /appointments rejects times off the 20-minute grid', async () => {
  await withServer(createApp(createDb(), noCalendar), async (url) => {
    const res = await book(url, { doctorId: 3, startsAt: '2027-02-16T10:25', patientName: 'Patient A' });
    assert.equal(res.status, 400);
  });
});
