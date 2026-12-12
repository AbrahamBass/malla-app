using System.Net;
using System.Text;
using Microsoft.Extensions.Logging.Abstractions;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Payments;

namespace Sportta.Api.Tests;

public class FactusPayClientTests
{
    private const string CollectionJson =
        """{"data":{"reference_code":"BK-1","amount":"25000.00","status":"paid","breb_key":"k","qr":null}}""";

    private static readonly FactusCredentials Credentials = new(Guid.NewGuid(), "club@example.com", "secret");

    [Fact]
    public async Task Signs_in_again_when_the_token_is_revoked()
    {
        var factus = new Handler();
        var client = ClientFor(factus);
        await client.GetAsync(Credentials, "BK-1", default);
        factus.RevokedToken = "token-1";

        var collection = await client.GetAsync(Credentials, "BK-1", default);

        Assert.Equal(2, factus.SignIns);
        Assert.True(collection.IsPaid);
        Assert.Equal(25000m, collection.Amount);
    }

    [Fact]
    public async Task Reports_the_validation_message_of_the_provider()
    {
        var factus = new Handler
        {
            Collections = () => Reply(HttpStatusCode.UnprocessableEntity, """{"message":"The given data was invalid.","errors":{"amount":["El monto mínimo es 10000."]}}""")
        };

        var failure = await Assert.ThrowsAsync<DomainException>(() =>
            ClientFor(factus).CreateAsync(Credentials, "BK-1", 3000, TimeSpan.FromMinutes(20), default));

        Assert.Equal("PAYMENT_PROVIDER_REJECTED", failure.Code);
        Assert.Contains("El monto mínimo es 10000.", failure.Message);
    }

    [Fact]
    public async Task Turns_an_html_answer_into_a_provider_error()
    {
        var factus = new Handler { Collections = () => Reply(HttpStatusCode.OK, "<html>login</html>", "text/html") };

        var failure = await Assert.ThrowsAsync<DomainException>(() =>
            ClientFor(factus).CreateAsync(Credentials, "BK-1", 20000, TimeSpan.FromMinutes(20), default));

        Assert.Equal("PAYMENT_PROVIDER_ERROR", failure.Code);
    }

    [Fact]
    public async Task Does_not_hide_a_redirect_behind_the_page_it_leads_to()
    {
        var factus = new Handler { Collections = () => new HttpResponseMessage(HttpStatusCode.Found) };

        var failure = await Assert.ThrowsAsync<DomainException>(() =>
            ClientFor(factus).CreateAsync(Credentials, "BK-1", 20000, TimeSpan.FromMinutes(20), default));

        Assert.Equal("PAYMENT_PROVIDER_ERROR", failure.Code);
    }

    [Fact]
    public async Task Treats_an_unknown_collection_as_failed_instead_of_an_error()
    {
        var factus = new Handler { Collections = () => Reply(HttpStatusCode.NotFound, """{"message":"Recaudo no encontrado"}""") };

        var collection = await ClientFor(factus).GetAsync(Credentials, "BK-404", default);

        Assert.True(collection.HasFailed);
        Assert.False(collection.IsPaid);
    }

    [Fact]
    public async Task Asks_the_provider_for_json()
    {
        var factus = new Handler();
        var client = ClientFor(factus);

        await client.GetAsync(Credentials, "BK-1", default);

        Assert.Contains("application/json", factus.LastAccept);
    }

    private static FactusPayClient ClientFor(Handler factus)
    {
        var http = new HttpClient(factus) { BaseAddress = new Uri("https://factus.test/") };
        http.DefaultRequestHeaders.Accept.Add(new System.Net.Http.Headers.MediaTypeWithQualityHeaderValue("application/json"));
        return new FactusPayClient(http, new FactusTokens(), NullLogger<FactusPayClient>.Instance);
    }

    private static HttpResponseMessage Reply(HttpStatusCode status, string body, string mediaType = "application/json") =>
        new(status) { Content = new StringContent(body, Encoding.UTF8, mediaType) };

    private sealed class Handler : HttpMessageHandler
    {
        public int SignIns { get; private set; }
        public string? RevokedToken { get; set; }
        public string LastAccept { get; private set; } = "";
        public Func<HttpResponseMessage>? Collections { get; set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
        {
            LastAccept = request.Headers.Accept.ToString();
            if (request.RequestUri!.AbsolutePath == "/auth")
                return Task.FromResult(Reply(HttpStatusCode.OK, $$"""{"token":"token-{{++SignIns}}"}"""));
            if (Collections is not null)
                return Task.FromResult(Collections());
            return Task.FromResult(request.Headers.Authorization!.Parameter == RevokedToken
                ? Reply(HttpStatusCode.Unauthorized, "{}")
                : Reply(HttpStatusCode.OK, CollectionJson));
        }
    }
}
