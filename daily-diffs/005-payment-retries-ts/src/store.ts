import type { DatabaseSync } from 'node:sqlite';

export type Order = { id: number; amount_cents: number };

/** Order persistence. Async, like the production database driver. */
export class OrderStore {
  private readonly db: DatabaseSync;

  constructor(db: DatabaseSync) {
    this.db = db;
  }

  /** Atomically claims the oldest pending order, or returns null when there is none. */
  async claimNext(): Promise<Order | null> {
    const row = this.db
      .prepare(
        `UPDATE orders SET status = 'processing'
         WHERE id = (SELECT id FROM orders WHERE status = 'pending' ORDER BY id LIMIT 1)
         RETURNING id, amount_cents`,
      )
      .get() as Order | undefined;
    return row ?? null;
  }

  async markPaid(id: number, chargeId: string): Promise<void> {
    this.db.prepare(`UPDATE orders SET status = 'paid', charge_id = ? WHERE id = ?`).run(chargeId, id);
  }

  async markFailed(id: number, reason: string): Promise<void> {
    this.db.prepare(`UPDATE orders SET status = 'failed', failure_reason = ? WHERE id = ?`).run(reason, id);
  }
}
