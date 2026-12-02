using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Controllers;
using Sportta.Api.Infrastructure.Idempotency;

namespace Sportta.Api.Tests;

public class CashApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private readonly ApiFactory _api;

    public CashApiTests(ApiFactory api) => _api = api;

    [Fact]
    public async Task Lists_a_registered_movement()
    {
        var client = await SignedIn();

        await Register(client, "expense", "supplies");
        var movements = await client.GetFromJsonAsync<JsonElement>("/api/cash-movements");

        Assert.Equal("manual", movements[0].GetProperty("source").GetString());
    }

    [Theory]
    [InlineData("expense", "sales", "2020-01-01")]
    [InlineData("income", "booking", "2020-01-01")]
    [InlineData("expense", "supplies", "2999-01-01")]
    public async Task Rejects_an_invalid_movement(string type, string category, string date)
    {
        var response = await Register(await SignedIn(), type, category, date);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Voids_a_movement_only_once()
    {
        var client = await SignedIn();
        var created = await (await Register(client, "income", "sales")).Content.ReadFromJsonAsync<JsonElement>();
        var url = $"/api/cash-movements/{created.GetProperty("id").GetString()}/void";

        var first = await client.PostAsJsonAsync(url, new VoidMovementRequest("Duplicated"));
        var second = await client.PostAsJsonAsync(url, new VoidMovementRequest("Duplicated"));

        Assert.Equal(HttpStatusCode.NoContent, first.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
    }

    private static Task<HttpResponseMessage> Register(HttpClient client, string type, string category, string date = "2020-01-01")
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/cash-movements")
        {
            Content = JsonContent.Create(new { date, concept = "Water", type, category, method = "cash", amount = 100 })
        };
        request.Headers.Add(IdempotencyFilter.Header, Guid.NewGuid().ToString());
        return client.SendAsync(request);
    }

    private async Task<HttpClient> SignedIn()
    {
        var username = $"user.{Guid.NewGuid():N}"[..20];
        var client = _api.CreateClient();
        client.DefaultRequestHeaders.Add(AuthController.PlatformKeyHeader, ApiFactory.PlatformKey);
        await client.PostAsJsonAsync("/api/auth/signup", new SignupRequest("Club", "Owner", username, Password));
        var login = await (await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(username, Password)))
            .Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.AccessToken);
        return client;
    }
}
