using System.Net;

namespace Catalog.Tests;

public class CatalogTests
{
    [Fact]
    public async Task Lists_only_my_store()
    {
        using var api = new Api();
        var page = await api.Catalog(store: 2);
        Assert.Equal(["USB-C Hub", "Mechanical Keyboard", "27\" Monitor"], page!.Products.Select(p => p.Name));
    }

    [Fact]
    public async Task Cannot_change_another_stores_product()
    {
        using var api = new Api();
        Assert.Equal(HttpStatusCode.NotFound, (await api.SetPrice(store: 1, product: 4, priceCents: 1)).StatusCode);
    }

    [Fact]
    public async Task Updates_my_product()
    {
        using var api = new Api();
        await api.SetPrice(store: 1, product: 1, priceCents: 40000);
        Assert.Equal(40000, (await api.Catalog(store: 1))!.Products[0].PriceCents);
    }
}
