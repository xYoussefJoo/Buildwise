import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './passwords.ts';

export function createDb(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE users (
      id            INTEGER PRIMARY KEY,
      email         TEXT NOT NULL UNIQUE,
      name          TEXT NOT NULL,
      password_hash TEXT NOT NULL
    );
  `);
  const insert = db.prepare('INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)');
  insert.run('mariam@example.com', 'Mariam Hassan', hashPassword('correct horse battery'));
  insert.run('omar@example.com', 'Omar Khaled', hashPassword('omar-password-1'));
  return db;
}
