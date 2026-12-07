using Dapper;
using Microsoft.Data.Sqlite;

namespace Accounts;

/// <summary>An in-memory SQLite database, seeded on start. Each request opens its own connection.</summary>
public class Db : IDisposable
{
    private readonly string _connectionString = $"Data Source=accounts-{Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private readonly SqliteConnection _keepAlive;

    public Db()
    {
        _keepAlive = new SqliteConnection(_connectionString);
        _keepAlive.Open();
        _keepAlive.Execute(Schema.Sql);
        _keepAlive.Execute(
            "INSERT INTO users (email, name, password_hash) VALUES (@Email, @Name, @Hash)",
            new[]
            {
                new { Email = "mariam@example.com", Name = "Mariam Hassan", Hash = Passwords.Hash("correct horse battery") },
                new { Email = "omar@example.com", Name = "Omar Khaled", Hash = Passwords.Hash("omar-password-1") },
            });
    }

    public virtual SqliteConnection Open()
    {
        var connection = new SqliteConnection(_connectionString);
        connection.Open();
        return connection;
    }

    public void Dispose() => _keepAlive.Dispose();
}
