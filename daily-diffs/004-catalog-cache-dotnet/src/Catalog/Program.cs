using Catalog;
using Dapper;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<Db>();

var app = builder.Build();

const int PageSize = 20;

// GET /products?page=1
// The signed-in store's catalog, 20 per page.
app.MapGet("/products", (int? page, HttpContext context, Db db) =>
{
    if (Auth.CurrentStoreId(context) is not { } storeId)
        return Results.Json(new { error = "not_signed_in" }, statusCode: 401);

    var p = Math.Max(1, page ?? 1);
    using var connection = db.Open();
    var products = connection.Query<Product>(
        """
        SELECT id AS Id, name AS Name, price_cents AS PriceCents FROM products
        WHERE store_id = @storeId
        ORDER BY id
        LIMIT @pageSize OFFSET @offset
        """,
        new { storeId, pageSize = PageSize, offset = (p - 1) * PageSize }).ToList();

    return Results.Ok(new CatalogPage(products, p));
});

// PUT /products/{id}/price { priceCents }
// Changes the price of one of the signed-in store's products.
app.MapPut("/products/{id:long}/price", (long id, PriceChange body, HttpContext context, Db db) =>
{
    if (Auth.CurrentStoreId(context) is not { } storeId)
        return Results.Json(new { error = "not_signed_in" }, statusCode: 401);

    if (body.PriceCents is not > 0)
        return Results.BadRequest(new { error = "invalid_price" });

    using var connection = db.Open();
    var changed = connection.Execute(
        "UPDATE products SET price_cents = @price WHERE id = @id AND store_id = @storeId",
        new { price = body.PriceCents, id, storeId });

    return changed == 0
        ? Results.NotFound(new { error = "not_found" })
        : Results.Ok(new { id, priceCents = body.PriceCents });
});

app.Run();

public record Product(long Id, string Name, long PriceCents);
public record CatalogPage(List<Product> Products, int Page);
public record PriceChange(long? PriceCents);

public partial class Program;
