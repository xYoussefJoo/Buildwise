import { createApp } from './app.ts';
import { createDb } from './db.ts';

const port = Number(process.env.PORT ?? 3000);

createApp(createDb()).listen(port, () => {
  console.log(`Accounts API on http://localhost:${port}`);
});
