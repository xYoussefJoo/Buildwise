namespace Payments;

/// <param name="IdempotencyKey">If the same key is sent twice, the provider returns the first charge instead of charging again.</param>
public record CaptureRequest(long OrderId, long AmountCents, string? IdempotencyKey = null);

/// <summary>The card payment provider (an external HTTP API). CaptureAsync charges the customer's saved card.</summary>
public interface IPaymentProvider
{
    Task<string> CaptureAsync(CaptureRequest request);
}
