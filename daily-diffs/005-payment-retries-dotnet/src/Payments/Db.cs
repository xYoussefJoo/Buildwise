using Dapper;
using Microsoft.Data.Sqlite;

namespace Payments;

/// <summary>A SQLite database file in the temp folder, created fresh and seeded. Each call opens its own connection.</summary>
public sealed class Db : IDisposable
{
    private readonly string _path = Path.Combine(Path.GetTempPath(), $"payments-{Guid.NewGuid():N}.db");
    private readonly string _connectionString;

    public Db()
    {
        _connectionString = new SqliteConnectionStringBuilder { DataSource = _path, Pooling = false }.ToString();
        using var connection = Open();
        connection.Execute(Schema.Sql);
        connection.Execute("""
            INSERT INTO orders (customer, amount_cents) VALUES
              ('Mariam Hassan', 45000), ('Omar Khaled', 120000), ('Sara Adel', 89000);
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
