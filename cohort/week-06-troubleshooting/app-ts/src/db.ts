import { DatabaseSync } from 'node:sqlite';

export function createDb(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE doctors (
      id   INTEGER PRIMARY KEY,
      name TEXT NOT NULL
    );
    CREATE TABLE appointments (
      id           INTEGER PRIMARY KEY,
      doctor_id    INTEGER NOT NULL REFERENCES doctors(id),
      patient_name TEXT NOT NULL,
      starts_at    TEXT NOT NULL,
      status       TEXT NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'cancelled')),
      created_at   TEXT NOT NULL
    );
    CREATE INDEX appointments_by_doctor ON appointments (doctor_id, starts_at);
  `);
  const insert = db.prepare('INSERT INTO doctors (id, name) VALUES (?, ?)');
  ['Dr. Hala Fawzy', 'Dr. Karim Saleh', 'Dr. Mona Ezzat', 'Dr. Tarek Amin',
   'Dr. Dina Lotfy', 'Dr. Sherif Nabil', 'Dr. Rania Samir', 'Dr. Adel Mansour']
    .forEach((name, i) => insert.run(i + 1, name));
  return db;
}
