import express from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { sharedCalendar, type Calendar } from './calendar.ts';
import { log } from './log.ts';

const SLOT = /^\d{4}-\d{2}-\d{2}T\d{2}:(00|20|40)$/; // 20-minute slots

export function createApp(db: DatabaseSync, calendar: Calendar = sharedCalendar) {
  const app = express();
  app.use(express.json());

  // POST /appointments { doctorId, startsAt: "2027-02-16T10:20", patientName }
  app.post('/appointments', async (req, res) => {
    const doctorId = Number(req.body?.doctorId);
    const startsAt = String(req.body?.startsAt ?? '');
    const patientName = String(req.body?.patientName ?? '').trim();

    if (!Number.isInteger(doctorId) || !SLOT.test(startsAt) || !patientName) {
      res.status(400).json({ error: 'invalid_booking' });
      return;
    }

    const taken = db
      .prepare(`SELECT id FROM appointments WHERE doctor_id = ? AND starts_at = ? AND status = 'booked'`)
      .get(doctorId, startsAt);
    if (taken) {
      res.status(409).json({ error: 'slot_taken' });
      return;
    }

    try {
      await calendar.reserve(doctorId, startsAt);
    } catch (err) {
      log('error', 'calendar sync failed', { doctorId, startsAt, err: String(err) });
      res.status(502).json({ error: 'calendar_unavailable' });
      return;
    }

    const { lastInsertRowid } = db
      .prepare('INSERT INTO appointments (doctor_id, patient_name, starts_at, created_at) VALUES (?, ?, ?, ?)')
      .run(doctorId, patientName, startsAt, new Date().toISOString());

    log('info', 'booking created', { appointmentId: Number(lastInsertRowid), doctorId, startsAt });
    res.status(201).json({ id: Number(lastInsertRowid) });
  });

  // GET /doctors/:id/schedule?date=2027-02-16
  app.get('/doctors/:id/schedule', (req, res) => {
    const date = String(req.query.date ?? '');
    const rows = db
      .prepare(
        `SELECT id, patient_name, starts_at FROM appointments
         WHERE doctor_id = ? AND starts_at LIKE ? AND status = 'booked'
         ORDER BY starts_at`,
      )
      .all(Number(req.params.id), `${date}%`);
    res.json(rows);
  });

  return app;
}
