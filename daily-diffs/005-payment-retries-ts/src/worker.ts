import type { PaymentProvider } from './payments.ts';
import type { OrderStore } from './store.ts';

/** Captures payment for pending orders, one at a time. */
export function createPaymentWorker(store: OrderStore, provider: PaymentProvider) {
  return {
    /** Processes one pending order. Returns false when there is nothing to do. */
    async runOnce(): Promise<boolean> {
      const order = await store.claimNext();
      if (!order) return false;

      try {
        const { chargeId } = await provider.capture({ orderId: order.id, amountCents: order.amount_cents });
        await store.markPaid(order.id, chargeId);
      } catch (err) {
        await store.markFailed(order.id, err instanceof Error ? err.message : String(err));
      }
      return true;
    },
  };
}
