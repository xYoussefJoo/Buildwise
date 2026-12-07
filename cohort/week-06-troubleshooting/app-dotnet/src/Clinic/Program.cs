using System.Text.RegularExpressions;
using Clinic;
using Dapper;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<Db>();
builder.Services.AddSingleton<ICalendar, SharedCalendar>();

var app = builder.Build();
var slot = new Regex(@"^\d{4}-\d{2}-\d{2}T\d{2}:(00|20|40)$"); // 20-minute slots

// POST /appointments { doctorId, startsAt: "2027-02-16T10:20", patientName }
app.MapPost("/appointments", async (BookingRequest body, Db db, ICalendar calendar) =>
{
    var patientName = (body.PatientName ?? "").Trim();
    if (body.DoctorId is not { } doctorId || body.StartsAt is not { } startsAt || !slot.IsMatch(startsAt) || patientName == "")
        return Results.BadRequest(new { error = "invalid_booking" });

    using var connection = db.Open();
    var taken = connection.QuerySingleOrDefault<long?>(
        "SELECT id FROM appointments WHERE doctor_id = @doctorId AND starts_at = @startsAt AND status = 'booked'",
        new { doctorId, startsAt });
    if (taken is not null)
        return Results.Conflict(new { error = "slot_taken" });

    try
    {
        await calendar.ReserveAsync(doctorId, startsAt);
    }
    catch (Exception ex)
    {
        Log.Write("error", "calendar sync failed", new { doctorId, startsAt, err = ex.Message });
        return Results.Json(new { error = "calendar_unavailable" }, statusCode: 502);
    }

    var id = connection.ExecuteScalar<long>(
        """
        INSERT INTO appointments (doctor_id, patient_name, starts_at, created_at)
        VALUES (@doctorId, @patientName, @startsAt, @createdAt);
        SELECT last_insert_rowid();
        """,
        new { doctorId, patientName, startsAt, createdAt = DateTime.UtcNow.ToString("O") });

    Log.Write("info", "booking created", new { appointmentId = id, doctorId, startsAt });
    return Results.Created($"/appointments/{id}", new { id });
});

// GET /doctors/{id}/schedule?date=2027-02-16
app.MapGet("/doctors/{id:long}/schedule", (long id, string? date, Db db) =>
{
    using var connection = db.Open();
    return connection.Query(
        """
        SELECT id, patient_name AS patientName, starts_at AS startsAt FROM appointments
        WHERE doctor_id = @id AND starts_at LIKE @prefix AND status = 'booked'
        ORDER BY starts_at
        """,
        new { id, prefix = $"{date}%" });
});

app.Run();

public record BookingRequest(long? DoctorId, string? StartsAt, string? PatientName);

public partial class Program;
