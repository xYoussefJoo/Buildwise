namespace Payments.Tests;

/// <summary>Records every capture. <c>fail</c> decides, per call, whether to throw instead of charging.</summary>
public sealed class FakeProvider(Func<int, string?>? fail = null) : IPaymentProvider
{
    public List<CaptureRequest> Captures { get; } = [];

    public Task<string> CaptureAsync(CaptureRequest request)
    {
        lock (Captures) Captures.Add(request);
        var error = fail?.Invoke(Captures.Count);
        return error is null ? Task.FromResult($"ch_{Captures.Count}") : Task.FromException<string>(new InvalidOperationException(error));
    }
}
