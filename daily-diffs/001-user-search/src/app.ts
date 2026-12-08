import express from 'express';
import type { DatabaseSync } from 'node:sqlite';

export function createApp(db: DatabaseSync) {
  const app = express();
  app.use(express.json());

  // GET /users/:id
  // One user with their team name.
  app.get('/users/:id', (req, res) => {
    const user = db
      .prepare(
        `SELECT users.id, users.name, users.email, teams.name AS team
         FROM users
         JOIN teams ON teams.id = users.team_id
         WHERE users.id = ?`,
      )
      .get(Number(req.params.id));

    if (!user) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    res.json(user);
  });

  return app;
}
