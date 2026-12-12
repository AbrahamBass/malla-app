using System.Net.Http.Json;
using System.Text.Json;
using Sportta.Api.Infrastructure.Json;

namespace Sportta.Api.Infrastructure.Notifications;

public static class AgentEvents
{
    public const string PaymentSettled = "payment.settled";
    public const string PaymentNeedsReview = "payment.needs_review";
}

public interface IAgentWebhookClient
{
    Task SendAsync(string url, string secret, string eventName, Guid deliveryId, object payload, CancellationToken token);
}

public class AgentWebhookClient(HttpClient http, ILogger<AgentWebhookClient> logger) : IAgentWebhookClient
{
    public const string SecretHeader = "X-Webhook-Secret";
    public const string EventHeader = "X-Event";
    public const string DeliveryHeader = "X-Delivery-Id";

    private static readonly JsonSerializerOptions Json = Create();

    public async Task SendAsync(string url, string secret, string eventName, Guid deliveryId, object payload, CancellationToken token)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, url) { Content = JsonContent.Create(payload, options: Json) };
        request.Headers.Add(SecretHeader, secret);
        request.Headers.Add(EventHeader, eventName);
        request.Headers.Add(DeliveryHeader, deliveryId.ToString());
        using var response = await http.SendAsync(request, token);
        logger.LogInformation("Agent webhook {Event} answered {StatusCode}", eventName, (int)response.StatusCode);
        if (!response.IsSuccessStatusCode)
            throw new HttpRequestException($"The agent webhook answered {(int)response.StatusCode}.");
    }

    private static JsonSerializerOptions Create()
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        JsonSetup.Configure(options);
        return options;
    }
}

public static class AgentWebhookSetup
{
    private static readonly TimeSpan CallTimeout = TimeSpan.FromSeconds(10);

    public static IServiceCollection AddAgentWebhook(this IServiceCollection services)
    {
        services.AddHttpClient<IAgentWebhookClient, AgentWebhookClient>(client => client.Timeout = CallTimeout)
            .ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { AllowAutoRedirect = false });
        return services;
    }
}
