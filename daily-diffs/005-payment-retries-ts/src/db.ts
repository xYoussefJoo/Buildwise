import { DatabaseSync } from 'node:sqlite';

export function createDb(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE orders (
      id             INTEGER PRIMARY KEY,
      customer       TEXT NOT NULL,
      amount_cents   INTEGER NOT NULL CHECK (amount_cents > 0),
      status         TEXT NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending', 'processing', 'paid', 'failed')),
      charge_id      TEXT,
      failure_reason TEXT
    );
  `);
  const insert = db.prepare('INSERT INTO orders (customer, amount_cents) VALUES (?, ?)');
  insert.run('Mariam Hassan', 45000);
  insert.run('Omar Khaled', 120000);
  insert.run('Sara Adel', 89000);
  return db;
}
