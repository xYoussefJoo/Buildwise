using System.Net;

namespace People.Tests;

public class UserTests
{
    [Fact]
    public async Task Returns_the_user_with_their_team()
    {
        using var api = new Api();
        var res = await api.Client.GetAsync("/users/1");

        Assert.Equal(HttpStatusCode.OK, res.StatusCode);
        Assert.Equal("""{"id":1,"name":"Mariam Hassan","email":"mariam@example.com","team":"Platform"}""",
            await res.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Returns_404_for_an_unknown_user()
    {
        using var api = new Api();
        Assert.Equal(HttpStatusCode.NotFound, (await api.Client.GetAsync("/users/999")).StatusCode);
    }
}
