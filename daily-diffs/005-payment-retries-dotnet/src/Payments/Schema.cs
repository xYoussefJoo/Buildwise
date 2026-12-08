namespace Payments;

public static class Schema
{
    public const string Sql = """
        CREATE TABLE orders (
          id             INTEGER PRIMARY KEY,
          customer       TEXT NOT NULL,
          amount_cents   INTEGER NOT NULL CHECK (amount_cents > 0),
          status         TEXT NOT NULL DEFAULT 'pending'
                         CHECK (status IN ('pending', 'processing', 'paid', 'failed')),
          charge_id      TEXT,
          failure_reason TEXT
        );
        """;
}
