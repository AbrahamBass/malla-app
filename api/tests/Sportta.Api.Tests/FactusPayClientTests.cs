using System.Net;
using System.Text;
using Sportta.Api.Infrastructure.Payments;

namespace Sportta.Api.Tests;

public class FactusPayClientTests
{
    private const string CollectionJson =
        """{"data":{"reference_code":"BK-1","amount":"25000.00","status":"paid","breb_key":"k","qr":null}}""";

    [Fact]
    public async Task Signs_in_again_when_the_token_is_revoked()
    {
        var factus = new Handler();
        var http = new HttpClient(factus) { BaseAddress = new Uri("https://factus.test/") };
        var client = new FactusPayClient(http, new FactusTokens());
        var credentials = new FactusCredentials(Guid.NewGuid(), "club@example.com", "secret");
        await client.GetAsync(credentials, "BK-1", default);
        factus.RevokedToken = "token-1";

        var collection = await client.GetAsync(credentials, "BK-1", default);

        Assert.Equal(2, factus.SignIns);
        Assert.True(collection.IsPaid);
        Assert.Equal(25000m, collection.Amount);
    }

    private sealed class Handler : HttpMessageHandler
    {
        public int SignIns { get; private set; }
        public string? RevokedToken { get; set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
        {
            if (request.RequestUri!.AbsolutePath == "/auth")
                return Reply(HttpStatusCode.OK, $$"""{"token":"token-{{++SignIns}}"}""");
            return request.Headers.Authorization!.Parameter == RevokedToken
                ? Reply(HttpStatusCode.Unauthorized, "{}")
                : Reply(HttpStatusCode.OK, CollectionJson);
        }

        private static Task<HttpResponseMessage> Reply(HttpStatusCode status, string body) =>
            Task.FromResult(new HttpResponseMessage(status) { Content = new StringContent(body, Encoding.UTF8, "application/json") });
    }
}
