using Microsoft.AspNetCore.Mvc.Testing;

namespace People.Tests;

/// <summary>Starts the app in memory with a fresh database.</summary>
public sealed class Api : IDisposable
{
    private readonly WebApplicationFactory<Program> _factory = new();

    public HttpClient Client => _factory.CreateClient();

    public void Dispose() => _factory.Dispose();
}
