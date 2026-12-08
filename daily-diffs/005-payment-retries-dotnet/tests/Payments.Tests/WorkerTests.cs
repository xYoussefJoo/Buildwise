using Dapper;

namespace Payments.Tests;

public class WorkerTests
{
    private static string StatusOf(Db db, long id)
    {
        using var c = db.Open();
        return c.ExecuteScalar<string>("SELECT status FROM orders WHERE id = @id", new { id })!;
    }

    [Fact]
    public async Task Captures_the_oldest_pending_order_and_marks_it_paid()
    {
        using var db = new Db();
        var provider = new FakeProvider();
        Assert.True(await new PaymentWorker(new OrderStore(db), provider).RunOnceAsync());
        Assert.Equal([1L], provider.Captures.Select(c => c.OrderId));
        Assert.Equal("paid", StatusOf(db, 1));
    }

    [Fact]
    public async Task Marks_the_order_failed_when_the_capture_fails()
    {
        using var db = new Db();
        await new PaymentWorker(new OrderStore(db), new FakeProvider(_ => "card_declined")).RunOnceAsync();
        Assert.Equal("failed", StatusOf(db, 1));
    }

    [Fact]
    public async Task Returns_false_when_nothing_is_pending()
    {
        using var db = new Db();
        using (var c = db.Open()) c.Execute("UPDATE orders SET status = 'paid'");
        Assert.False(await new PaymentWorker(new OrderStore(db), new FakeProvider()).RunOnceAsync());
    }
}
