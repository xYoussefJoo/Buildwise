namespace Payments;

/// <summary>Captures payment for pending orders, one at a time.</summary>
public sealed class PaymentWorker(OrderStore store, IPaymentProvider provider)
{
    /// <summary>Processes one pending order. Returns false when there is nothing to do.</summary>
    public async Task<bool> RunOnceAsync()
    {
        var order = await store.ClaimNextAsync();
        if (order is null) return false;

        try
        {
            var chargeId = await provider.CaptureAsync(new CaptureRequest(order.Id, order.AmountCents));
            await store.MarkPaidAsync(order.Id, chargeId);
        }
        catch (Exception ex)
        {
            await store.MarkFailedAsync(order.Id, ex.Message);
        }
        return true;
    }
}
