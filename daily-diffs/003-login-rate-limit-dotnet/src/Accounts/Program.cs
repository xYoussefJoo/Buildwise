using Accounts;
using Dapper;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<Db>();

var app = builder.Build();

// POST /login { email, password }
app.MapPost("/login", (LoginRequest body, Db db) =>
{
    var email = (body.Email ?? "").Trim().ToLowerInvariant();
    using var connection = db.Open();
    var user = connection.QuerySingleOrDefault<User>(
        "SELECT id AS Id, name AS Name, password_hash AS PasswordHash FROM users WHERE email = @email", new { email });

    if (user is null || !Passwords.Verify(body.Password ?? "", user.PasswordHash))
        return Results.Json(new { error = "invalid_credentials" }, statusCode: 401);

    return Results.Ok(new { id = user.Id, name = user.Name });
});

app.Run();

public record LoginRequest(string? Email, string? Password);
public record User(long Id, string Name, string PasswordHash);

public partial class Program;
