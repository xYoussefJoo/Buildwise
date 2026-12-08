import type { Request } from 'express';

/**
 * Every shop owner signs in through the platform gateway, which passes the
 * owner's store id in X-Store-Id. Requests without it never reach this API.
 */
export function currentStoreId(req: Request): number | null {
  const id = Number(req.header('x-store-id'));
  return Number.isInteger(id) && id > 0 ? id : null;
}
