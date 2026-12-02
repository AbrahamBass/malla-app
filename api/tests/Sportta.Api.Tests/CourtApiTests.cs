using System.Net;
using System.Net.Http.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Idempotency;

namespace Sportta.Api.Tests;

public class CourtApiTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory _api;

    public CourtApiTests(ApiFactory api) => _api = api;

    [Fact]
    public async Task Rejects_anonymous_requests()
    {
        var response = await _api.CreateClient().GetAsync("/api/courts");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Forbids_a_receptionist_from_creating_courts()
    {
        var client = _api.ClientFor(Guid.NewGuid(), "Receptionist");

        var response = await Create(client, "key-1", "Court A");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Hides_courts_of_other_businesses()
    {
        await Create(_api.ClientFor(Guid.NewGuid()), "key-1", "Court A");

        var courts = await _api.ClientFor(Guid.NewGuid()).GetFromJsonAsync<List<CourtResponse>>("/api/courts");

        Assert.NotNull(courts);
        Assert.Empty(courts);
    }

    [Fact]
    public async Task Creates_a_single_court_when_the_request_is_repeated()
    {
        var client = _api.ClientFor(Guid.NewGuid());

        var first = await Create(client, "key-1", "Court A");
        var second = await Create(client, "key-1", "Court A");
        var courts = await client.GetFromJsonAsync<List<CourtResponse>>("/api/courts");

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.Created, second.StatusCode);
        Assert.True(second.Headers.Contains(IdempotencyFilter.ReplayHeader));
        Assert.Equal(await first.Content.ReadAsStringAsync(), await second.Content.ReadAsStringAsync());
        Assert.Single(courts!);
    }

    [Fact]
    public async Task Rejects_a_key_reused_with_a_different_body()
    {
        var client = _api.ClientFor(Guid.NewGuid());
        await Create(client, "key-1", "Court A");

        var response = await Create(client, "key-1", "Court B");

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
    }

    [Fact]
    public async Task Requires_an_idempotency_key()
    {
        var response = await _api.ClientFor(Guid.NewGuid())
            .PostAsJsonAsync("/api/courts", new CourtRequest("Court A", "Padel", 50000, null));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private static Task<HttpResponseMessage> Create(HttpClient client, string key, string name)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/courts")
        {
            Content = JsonContent.Create(new CourtRequest(name, "Padel", 50000, null))
        };
        request.Headers.Add(IdempotencyFilter.Header, key);
        return client.SendAsync(request);
    }
}
