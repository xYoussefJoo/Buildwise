import type { PaymentProvider } from '../src/payments.ts';

/** Records every capture. `fail` decides, per call, whether to throw instead of charging. */
export function fakeProvider(fail: (call: number) => string | null = () => null) {
  const captures: { orderId: number; amountCents: number; idempotencyKey?: string }[] = [];
  const provider: PaymentProvider = {
    async capture(request) {
      captures.push(request);
      const error = fail(captures.length);
      if (error) throw new Error(error);
      return { chargeId: `ch_${captures.length}` };
    },
  };
  return { provider, captures };
}
