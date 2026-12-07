namespace Clinic;

/// <summary>
/// The clinic chain's shared calendar service (an external HTTP API).
/// Every booking is mirrored there so doctors see it on their phones.
/// Typical latency: 30–80 ms.
/// </summary>
public interface ICalendar
{
    Task ReserveAsync(long doctorId, string startsAt);
}

public sealed class SharedCalendar : ICalendar
{
    public Task ReserveAsync(long doctorId, string startsAt) => Task.Delay(30 + Random.Shared.Next(50));
}
