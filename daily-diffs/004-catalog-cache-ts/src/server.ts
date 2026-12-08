import { createApp } from './app.ts';
import { createDb } from './db.ts';

const port = Number(process.env.PORT ?? 3000);

createApp(createDb()).listen(port, () => {
  console.log(`Catalog API on http://localhost:${port}`);
});
