import { DatabaseSync } from 'node:sqlite';

export function createDb(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE teams (
      id   INTEGER PRIMARY KEY,
      name TEXT NOT NULL
    );
    CREATE TABLE users (
      id            INTEGER PRIMARY KEY,
      name          TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      team_id       INTEGER NOT NULL REFERENCES teams(id)
    );
  `);
  seed(db);
  return db;
}

function seed(db: DatabaseSync): void {
  const insertTeam = db.prepare('INSERT INTO teams (id, name) VALUES (?, ?)');
  ['Platform', 'Payments', 'Growth'].forEach((name, i) => insertTeam.run(i + 1, name));

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, team_id) VALUES (?, ?, ?, ?)',
  );
  const people: [string, string, number][] = [
    ['Mariam Hassan', 'mariam@example.com', 1],
    ['Omar Khaled', 'omar@example.com', 2],
    ['Sara Adel', 'sara@example.com', 3],
    ['Youssef Nabil', 'youssef@example.com', 1],
    ['Nour Ali', 'nour@example.com', 2],
  ];
  for (const [name, email, teamId] of people) {
    insertUser.run(name, email, `pbkdf2$100000$${email}$hash`, teamId);
  }
}
