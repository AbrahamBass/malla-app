using System.Collections.Concurrent;
using System.Text.Json;
using Sportta.Api.Infrastructure.Json;
using Sportta.Api.Infrastructure.Notifications;

namespace Sportta.Api.Tests;

public record SentWebhook(string Url, string Secret, string Event, Guid DeliveryId, JsonElement Body);

public class FakeAgentWebhook : IAgentWebhookClient
{
    private static readonly JsonSerializerOptions Json = Create();

    public ConcurrentQueue<SentWebhook> Sent { get; } = new();

    public bool IsDown { get; set; }

    public Task SendAsync(string url, string secret, string eventName, Guid deliveryId, object payload, CancellationToken token)
    {
        if (IsDown)
            throw new HttpRequestException("down");
        var body = JsonSerializer.SerializeToElement(payload, Json);
        Sent.Enqueue(new SentWebhook(url, secret, eventName, deliveryId, body));
        return Task.CompletedTask;
    }

    private static JsonSerializerOptions Create()
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        JsonSetup.Configure(options);
        return options;
    }
}
