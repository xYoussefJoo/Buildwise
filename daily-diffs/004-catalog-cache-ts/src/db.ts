import { DatabaseSync } from 'node:sqlite';

export function createDb(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE stores (
      id   INTEGER PRIMARY KEY,
      name TEXT NOT NULL
    );
    CREATE TABLE products (
      id          INTEGER PRIMARY KEY,
      store_id    INTEGER NOT NULL REFERENCES stores(id),
      name        TEXT NOT NULL,
      price_cents INTEGER NOT NULL CHECK (price_cents > 0)
    );
    CREATE INDEX products_by_store ON products (store_id, id);
  `);
  db.prepare('INSERT INTO stores (id, name) VALUES (?, ?)').run(1, 'Nile Books');
  db.prepare('INSERT INTO stores (id, name) VALUES (?, ?)').run(2, 'Delta Tech');
  const insert = db.prepare('INSERT INTO products (store_id, name, price_cents) VALUES (?, ?, ?)');
  insert.run(1, 'Clean Code', 45000);
  insert.run(1, 'The Pragmatic Programmer', 52000);
  insert.run(1, 'Designing Data-Intensive Applications', 89000);
  insert.run(2, 'USB-C Hub', 120000);
  insert.run(2, 'Mechanical Keyboard', 260000);
  insert.run(2, '27" Monitor', 950000);
  return db;
}
