using Dapper;

namespace Payments;

public record Order(long Id, long AmountCents);

/// <summary>Order persistence. Async, like the production database driver.</summary>
public class OrderStore(Db db)
{
    /// <summary>Atomically claims the oldest pending order, or returns null when there is none.</summary>
    public virtual async Task<Order?> ClaimNextAsync()
    {
        using var connection = db.Open();
        return await connection.QueryFirstOrDefaultAsync<Order>(
            """
            UPDATE orders SET status = 'processing'
            WHERE id = (SELECT id FROM orders WHERE status = 'pending' ORDER BY id LIMIT 1)
            RETURNING id AS Id, amount_cents AS AmountCents
            """);
    }

    public virtual async Task MarkPaidAsync(long id, string chargeId)
    {
        using var connection = db.Open();
        await connection.ExecuteAsync("UPDATE orders SET status = 'paid', charge_id = @chargeId WHERE id = @id", new { id, chargeId });
    }

    public virtual async Task MarkFailedAsync(long id, string reason)
    {
        using var connection = db.Open();
        await connection.ExecuteAsync("UPDATE orders SET status = 'failed', failure_reason = @reason WHERE id = @id", new { id, reason });
    }
}
