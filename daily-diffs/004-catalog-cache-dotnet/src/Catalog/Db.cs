using Dapper;
using Microsoft.Data.Sqlite;

namespace Catalog;

/// <summary>An in-memory SQLite database, seeded on start. Each request opens its own connection.</summary>
public class Db : IDisposable
{
    private readonly string _connectionString = $"Data Source=catalog-{Guid.NewGuid():N};Mode=Memory;Cache=Shared";
    private readonly SqliteConnection _keepAlive;

    public Db()
    {
        _keepAlive = new SqliteConnection(_connectionString);
        _keepAlive.Open();
        _keepAlive.Execute("""
            CREATE TABLE stores (
              id   INTEGER PRIMARY KEY,
              name TEXT NOT NULL
            );
            CREATE TABLE products (
              id          INTEGER PRIMARY KEY,
              store_id    INTEGER NOT NULL REFERENCES stores(id),
              name        TEXT NOT NULL,
              price_cents INTEGER NOT NULL CHECK (price_cents > 0)
            );
            CREATE INDEX products_by_store ON products (store_id, id);
            INSERT INTO stores (id, name) VALUES (1, 'Nile Books'), (2, 'Delta Tech');
            INSERT INTO products (store_id, name, price_cents) VALUES
              (1, 'Clean Code', 45000),
              (1, 'The Pragmatic Programmer', 52000),
              (1, 'Designing Data-Intensive Applications', 89000),
              (2, 'USB-C Hub', 120000),
              (2, 'Mechanical Keyboard', 260000),
              (2, '27" Monitor', 950000);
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
