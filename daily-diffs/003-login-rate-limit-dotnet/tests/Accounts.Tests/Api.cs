using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace Accounts.Tests;

/// <summary>Starts the app in memory with a fresh database.</summary>
public sealed class Api(Action<IServiceCollection>? configure = null) : IDisposable
{
    private readonly WebApplicationFactory<Program> _factory = new WebApplicationFactory<Program>()
        .WithWebHostBuilder(web => web.ConfigureTestServices(services => configure?.Invoke(services)));

    public Task<HttpResponseMessage> Post(string path, object body) => _factory.CreateClient().PostAsJsonAsync(path, body);

    public void Dispose() => _factory.Dispose();
}
