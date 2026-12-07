using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace Clinic.Tests;

public class AppointmentTests : IDisposable
{
    private sealed class NoCalendar : ICalendar
    {
        public Task ReserveAsync(long doctorId, string startsAt) => Task.CompletedTask;
    }

    private readonly WebApplicationFactory<Program> _factory = new WebApplicationFactory<Program>()
        .WithWebHostBuilder(w => w.ConfigureTestServices(s => s.AddSingleton<ICalendar, NoCalendar>()));

    private Task<HttpResponseMessage> Book(object body) => _factory.CreateClient().PostAsJsonAsync("/appointments", body);

    [Fact]
    public async Task Books_a_free_slot()
    {
        var res = await Book(new { doctorId = 3, startsAt = "2027-02-16T10:20", patientName = "Patient A" });
        Assert.Equal(HttpStatusCode.Created, res.StatusCode);
    }

    [Fact]
    public async Task Refuses_a_slot_that_is_already_booked()
    {
        await Book(new { doctorId = 3, startsAt = "2027-02-16T10:20", patientName = "Patient A" });
        var res = await Book(new { doctorId = 3, startsAt = "2027-02-16T10:20", patientName = "Patient B" });
        Assert.Equal(HttpStatusCode.Conflict, res.StatusCode);
    }

    [Fact]
    public async Task Rejects_times_off_the_20_minute_grid()
    {
        var res = await Book(new { doctorId = 3, startsAt = "2027-02-16T10:25", patientName = "Patient A" });
        Assert.Equal(HttpStatusCode.BadRequest, res.StatusCode);
    }

    public void Dispose() => _factory.Dispose();
}
