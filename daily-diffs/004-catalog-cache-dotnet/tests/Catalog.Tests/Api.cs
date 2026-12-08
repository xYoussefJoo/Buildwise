using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace Catalog.Tests;

/// <summary>Starts the app in memory with a fresh database.</summary>
public sealed class Api(Action<IServiceCollection>? configure = null) : IDisposable
{
    private readonly WebApplicationFactory<Program> _factory = new WebApplicationFactory<Program>()
        .WithWebHostBuilder(web => web.ConfigureTestServices(services => configure?.Invoke(services)));

    public HttpClient Client => _factory.CreateClient();

    public Task<CatalogPage?> Catalog(long store) => Send<CatalogPage>(HttpMethod.Get, "/products", store);

    public async Task<HttpResponseMessage> SetPrice(long store, long product, long priceCents)
    {
        var request = new HttpRequestMessage(HttpMethod.Put, $"/products/{product}/price") { Content = JsonContent.Create(new { priceCents }) };
        request.Headers.Add("X-Store-Id", store.ToString());
        return await Client.SendAsync(request);
    }

    private async Task<T?> Send<T>(HttpMethod method, string path, long store)
    {
        var request = new HttpRequestMessage(method, path);
        request.Headers.Add("X-Store-Id", store.ToString());
        return await (await Client.SendAsync(request)).Content.ReadFromJsonAsync<T>();
    }

    public void Dispose() => _factory.Dispose();
}
