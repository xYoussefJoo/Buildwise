import express from 'express';
import type { DatabaseSync } from 'node:sqlite';

export function createApp(db: DatabaseSync) {
  const app = express();
  app.use(express.json());

  // GET /users/search?q=<text>&limit=<n>
  // Search users by name. Each result includes the user's team name.
  // Registered before /users/:id so "search" is not treated as an id.
  app.get('/users/search', (req, res) => {
    const q = String(req.query.q ?? '').trim();
    const limit = Math.min(Math.max(Math.trunc(Number(req.query.limit)) || 20, 1), 50);

    if (q.length < 2) {
      res.status(400).json({ error: 'query_too_short' });
      return;
    }

    const users = db
      .prepare(
        `SELECT id, name, email, team_id
         FROM users
         WHERE name LIKE '%${q}%'
         ORDER BY name
         LIMIT ?`,
      )
      .all(limit) as { id: number; name: string; email: string; team_id: number }[];

    const results = users.map((user) => {
      const team = db
        .prepare('SELECT name FROM teams WHERE id = ?')
        .get(user.team_id) as { name: string } | undefined;

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        team: team?.name ?? null,
      };
    });

    res.json({ results, count: results.length });
  });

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
