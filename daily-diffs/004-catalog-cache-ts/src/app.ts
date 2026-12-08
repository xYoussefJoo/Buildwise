import express from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { currentStoreId } from './auth.ts';

const PAGE_SIZE = 20;

export function createApp(db: DatabaseSync) {
  const app = express();
  app.use(express.json());

  // GET /products?page=1
  // The signed-in store's catalog, 20 per page.
  app.get('/products', (req, res) => {
    const storeId = currentStoreId(req);
    if (!storeId) {
      res.status(401).json({ error: 'not_signed_in' });
      return;
    }

    const page = Math.max(1, Math.trunc(Number(req.query.page)) || 1);
    const products = db
      .prepare(
        `SELECT id, name, price_cents FROM products
         WHERE store_id = ?
         ORDER BY id
         LIMIT ? OFFSET ?`,
      )
      .all(storeId, PAGE_SIZE, (page - 1) * PAGE_SIZE);

    res.json({ products, page });
  });

  // PUT /products/:id/price { priceCents }
  // Changes the price of one of the signed-in store's products.
  app.put('/products/:id/price', (req, res) => {
    const storeId = currentStoreId(req);
    if (!storeId) {
      res.status(401).json({ error: 'not_signed_in' });
      return;
    }

    const priceCents = Number(req.body?.priceCents);
    if (!Number.isInteger(priceCents) || priceCents <= 0) {
      res.status(400).json({ error: 'invalid_price' });
      return;
    }

    const { changes } = db
      .prepare('UPDATE products SET price_cents = ? WHERE id = ? AND store_id = ?')
      .run(priceCents, Number(req.params.id), storeId);

    if (changes === 0) {
      res.status(404).json({ error: 'not_found' });
      return;
    }
    res.json({ id: Number(req.params.id), priceCents });
  });

  return app;
}
