/**
 * The card payment provider (an external HTTP API). capture() charges the
 * customer's saved card. If the same idempotencyKey is sent twice, the
 * provider returns the first charge instead of charging again.
 */
export interface PaymentProvider {
  capture(request: { orderId: number; amountCents: number; idempotencyKey?: string }): Promise<{ chargeId: string }>;
}
