using Dapper;
using Microsoft.Data.Sqlite;

namespace Clinic;

/// <summary>A SQLite database file in the temp folder, created fresh on start. Each request opens its own connection.</summary>
public sealed class Db : IDisposable
{
    private readonly string _path = Path.Combine(Path.GetTempPath(), $"clinic-{Guid.NewGuid():N}.db");
    private readonly string _connectionString;

    public Db()
    {
        _connectionString = new SqliteConnectionStringBuilder { DataSource = _path, Pooling = false }.ToString();
        using var connection = Open();
        connection.Execute("""
            CREATE TABLE doctors (
              id   INTEGER PRIMARY KEY,
              name TEXT NOT NULL
            );
            CREATE TABLE appointments (
              id           INTEGER PRIMARY KEY,
              doctor_id    INTEGER NOT NULL REFERENCES doctors(id),
              patient_name TEXT NOT NULL,
              starts_at    TEXT NOT NULL,
              status       TEXT NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'cancelled')),
              created_at   TEXT NOT NULL
            );
            CREATE INDEX appointments_by_doctor ON appointments (doctor_id, starts_at);
            INSERT INTO doctors (id, name) VALUES
              (1, 'Dr. Hala Fawzy'), (2, 'Dr. Karim Saleh'), (3, 'Dr. Mona Ezzat'), (4, 'Dr. Tarek Amin'),
              (5, 'Dr. Dina Lotfy'), (6, 'Dr. Sherif Nabil'), (7, 'Dr. Rania Samir'), (8, 'Dr. Adel Mansour');
            """);
    }

    public SqliteConnection Open()
    {
        var connection = new SqliteConnection(_connectionString);
        connection.Open();
        return connection;
    }

    public void Dispose() => File.Delete(_path);
}
