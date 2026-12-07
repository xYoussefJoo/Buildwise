using Dapper;
using Microsoft.Data.Sqlite;

namespace People;

/// <summary>An in-memory SQLite database, seeded on start. Each request opens its own connection.</summary>
public class Db : IDisposable
{
    private readonly string _connectionString = $"Data Source=people-{Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private readonly SqliteConnection _keepAlive;

    public Db()
    {
        _keepAlive = new SqliteConnection(_connectionString);
        _keepAlive.Open();
        _keepAlive.Execute("""
            CREATE TABLE teams (
              id   INTEGER PRIMARY KEY,
              name TEXT NOT NULL
            );
            CREATE TABLE users (
              id            INTEGER PRIMARY KEY,
              name          TEXT NOT NULL,
              email         TEXT NOT NULL UNIQUE,
              password_hash TEXT NOT NULL,
              team_id       INTEGER NOT NULL REFERENCES teams(id)
            );
            INSERT INTO teams (id, name) VALUES (1, 'Platform'), (2, 'Payments'), (3, 'Growth');
            INSERT INTO users (name, email, password_hash, team_id) VALUES
              ('Mariam Hassan', 'mariam@example.com', 'pbkdf2$100000$mariam$hash', 1),
              ('Omar Khaled',   'omar@example.com',   'pbkdf2$100000$omar$hash',   2),
              ('Sara Adel',     'sara@example.com',   'pbkdf2$100000$sara$hash',   3),
              ('Youssef Nabil', 'youssef@example.com','pbkdf2$100000$youssef$hash',1),
              ('Nour Ali',      'nour@example.com',   'pbkdf2$100000$nour$hash',   2);
            """);
    }

    public virtual SqliteConnection Open()
    {
        var connection = new SqliteConnection(_connectionString);
        connection.Open();
        return connection;
    }

    public void Dispose() => _keepAlive.Dispose();
}
