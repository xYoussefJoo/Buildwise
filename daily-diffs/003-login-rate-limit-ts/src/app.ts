import express from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { verifyPassword } from './passwords.ts';

export function createApp(db: DatabaseSync) {
  const app = express();
  app.use(express.json());

  // POST /login { email, password }
  app.post('/login', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase();
    const password = String(req.body?.password ?? '');
    const user = db
      .prepare('SELECT id, name, password_hash FROM users WHERE email = ?')
      .get(email) as { id: number; name: string; password_hash: string } | undefined;

    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'invalid_credentials' });
      return;
    }
    res.json({ id: user.id, name: user.name });
  });

  return app;
}
