using Dapper;
using People;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<Db>();

var app = builder.Build();

// GET /users/{id}
// One user with their team name.
app.MapGet("/users/{id:long}", (long id, Db db) =>
{
    using var connection = db.Open();
    var user = connection.QuerySingleOrDefault<UserDto>(
        """
        SELECT users.id AS Id, users.name AS Name, users.email AS Email, teams.name AS Team
        FROM users
        JOIN teams ON teams.id = users.team_id
        WHERE users.id = @id
        """,
        new { id });

    return user is null ? Results.NotFound(new { error = "not_found" }) : Results.Ok(user);
});

app.Run();

public record UserDto(long Id, string Name, string Email, string Team);

public partial class Program;
