namespace Accounts;

public static class Schema
{
    public const string Sql = """
        CREATE TABLE users (
          id            INTEGER PRIMARY KEY,
          email         TEXT NOT NULL UNIQUE,
          name          TEXT NOT NULL,
          password_hash TEXT NOT NULL
        );
        """;
}
