using System.Net;
using System.Net.Http.Json;

namespace Accounts.Tests;

public class LoginTests
{
    [Fact]
    public async Task Login_accepts_the_right_password()
    {
        using var api = new Api();
        var res = await api.Post("/login", new { email = "mariam@example.com", password = "correct horse battery" });

        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        Assert.Equal("""{"id":1,"name":"Mariam Hassan"}""", await res.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Login_rejects_a_wrong_password()
    {
        using var api = new Api();
        var res = await api.Post("/login", new { email = "mariam@example.com", password = "wrong" });

        Assert.Equal(HttpStatusCode.Unauthorized, res.StatusCode);
        Assert.Equal("""{"error":"invalid_credentials"}""", await res.Content.ReadAsStringAsync());
    }
}
