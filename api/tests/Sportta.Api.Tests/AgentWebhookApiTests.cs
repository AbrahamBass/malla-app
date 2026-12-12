using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Sportta.Api.Contracts;
using Sportta.Api.Controllers;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Infrastructure.Notifications;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Tests;

public class AgentWebhookApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private const string Url = "https://n8n.example.test/webhook/pagos";
    private readonly ApiFactory _api;

    public AgentWebhookApiTests(ApiFactory api) => _api = api;

    [Fact]
    public async Task Configures_the_webhook_and_returns_the_secret_only_once()
    {
        var business = await NewBusiness();

        var saved = await business.Client.PutAsJsonAsync("/api/agent-webhook", new { url = Url });
        var status = await business.Client.GetFromJsonAsync<JsonElement>("/api/agent-webhook");

        var body = await saved.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        Assert.Equal(64, body.GetProperty("secret").GetString()!.Length);
        Assert.True(status.GetProperty("isConfigured").GetBoolean());
        Assert.Equal(Url, status.GetProperty("url").GetString());
        Assert.False(status.TryGetProperty("secret", out _));
    }

    [Theory]
    [InlineData("n8n.example.test/webhook")]
    [InlineData("ftp://n8n.example.test/hook")]
    [InlineData("hola")]
    public async Task Rejects_an_address_that_is_not_http(string url)
    {
        var business = await NewBusiness();

        var response = await business.Client.PutAsJsonAsync("/api/agent-webhook", new { url });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Removes_the_webhook()
    {
        var business = await NewBusiness();
        await business.Client.PutAsJsonAsync("/api/agent-webhook", new { url = Url });

        var removed = await business.Client.DeleteAsync("/api/agent-webhook");
        var status = await business.Client.GetFromJsonAsync<JsonElement>("/api/agent-webhook");

        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        Assert.False(status.GetProperty("isConfigured").GetBoolean());
    }

    [Fact]
    public async Task Allows_only_administrators_to_manage_the_webhook()
    {
        var business = await NewBusiness();
        var receptionist = _api.ClientFor(business.Id, "Receptionist");

        var response = await receptionist.GetAsync("/api/agent-webhook");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Notifies_the_webhook_when_a_transfer_is_settled()
    {
        var business = await NewBusiness();
        var secret = await Configure(business);
        var bookingId = await BookWithPendingTransfer(business);

        await SettleAsync(business.Id, bookingId);
        await RunNotificationJobsAsync(business.Id);

        var sent = _api.Webhook.Sent.Single(s => s.Body.GetProperty("booking").GetProperty("id").GetGuid() == bookingId);
        Assert.Equal(Url, sent.Url);
        Assert.Equal(secret, sent.Secret);
        Assert.Equal("payment.settled", sent.Event);
        Assert.Equal(20000, sent.Body.GetProperty("booking").GetProperty("paid").GetInt32());
        Assert.Equal(0, sent.Body.GetProperty("booking").GetProperty("pending").GetInt32());
        Assert.Equal("transfer", sent.Body.GetProperty("payment").GetProperty("method").GetString());
        Assert.Equal("paid", sent.Body.GetProperty("payment").GetProperty("status").GetString());
        Assert.Equal(SecretPhone, sent.Body.GetProperty("customer").GetProperty("phone").GetString());
    }

    [Fact]
    public async Task Does_not_queue_a_notification_without_a_webhook()
    {
        var business = await NewBusiness();
        var bookingId = await BookWithPendingTransfer(business);

        await SettleAsync(business.Id, bookingId);

        Assert.Equal(0, await NotificationJobsAsync(business.Id));
    }

    [Fact]
    public async Task Retries_the_notification_when_the_webhook_is_down()
    {
        var business = await NewBusiness();
        await Configure(business);
        var bookingId = await BookWithPendingTransfer(business);
        await SettleAsync(business.Id, bookingId);
        _api.Webhook.IsDown = true;

        await Assert.ThrowsAsync<HttpRequestException>(() => RunNotificationJobsAsync(business.Id));
        _api.Webhook.IsDown = false;
        await RunNotificationJobsAsync(business.Id);

        Assert.Contains(_api.Webhook.Sent, s => s.Body.GetProperty("booking").GetProperty("id").GetGuid() == bookingId);
    }

    private const string SecretPhone = "3105559999";

    private async Task<string> Configure(Business business)
    {
        var saved = await business.Client.PutAsJsonAsync("/api/agent-webhook", new { url = Url });
        return (await saved.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("secret").GetString()!;
    }

    private async Task<Guid> BookWithPendingTransfer(Business business)
    {
        await business.Client.PutAsJsonAsync("/api/payment-gateway", new GatewayRequest("club@example.com", "secret"));
        var booking = await Post(business.Client, "/api/bookings", new
        {
            courtId = business.CourtId,
            date = DateTime.UtcNow.AddHours(-5).AddDays(2).ToString("yyyy-MM-dd"),
            startHour = 10,
            endHour = 12,
            customerName = "Cliente Prueba",
            customerPhone = SecretPhone
        });
        var id = (await booking.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        await Post(business.Client, $"/api/bookings/{id}/payments", new { method = "transfer", amount = 20000 });
        return id;
    }

    private async Task SettleAsync(Guid businessId, Guid bookingId)
    {
        _api.Factus.MarkPaid(_api.Factus.References.Last());
        using var scope = _api.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Use(businessId);
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var payment = await db.BookingPayments.SingleAsync(p => p.BookingId == bookingId);
        await scope.ServiceProvider.GetRequiredService<PaymentSettlement>()
            .VerifyAsync(new VerifyPayment(payment.Id, false), CancellationToken.None);
    }

    private async Task<int> NotificationJobsAsync(Guid businessId)
    {
        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return await db.BackgroundJobs.CountAsync(j => j.BusinessId == businessId && j.Type == AgentNotifier.JobType);
    }

    private async Task RunNotificationJobsAsync(Guid businessId)
    {
        using var scope = _api.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Use(businessId);
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var handler = scope.ServiceProvider.GetServices<IJobHandler>().Single(h => h.Type == AgentNotifier.JobType);
        var jobs = await db.BackgroundJobs.Where(j => j.BusinessId == businessId && j.Type == AgentNotifier.JobType).ToListAsync();
        foreach (var job in jobs)
            await handler.HandleAsync(job.Payload, CancellationToken.None);
    }

    private static Task<HttpResponseMessage> Post<T>(HttpClient client, string url, T body)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, url) { Content = JsonContent.Create(body) };
        request.Headers.Add(IdempotencyFilter.Header, Guid.NewGuid().ToString());
        return client.SendAsync(request);
    }

    private async Task<Business> NewBusiness()
    {
        var username = $"user.{Guid.NewGuid():N}"[..20];
        var client = _api.CreateClient();
        client.DefaultRequestHeaders.Add(AuthController.PlatformKeyHeader, ApiFactory.PlatformKey);
        var signup = await (await client.PostAsJsonAsync("/api/auth/signup", new SignupRequest("Club", "Owner", username, Password)))
            .Content.ReadFromJsonAsync<SignupResponse>();
        var login = await (await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(username, Password)))
            .Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.AccessToken);
        await client.PutAsJsonAsync("/api/availability/schedule", new
        {
            maxDaysAhead = 30,
            week = new[] { "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday" }
                .Select(weekday => new { weekday, isActive = true, opensAt = "08:00", closesAt = "22:00" })
        });
        var court = await (await Post(client, "/api/courts", new CourtRequest("Cancha", "Pádel", 10_000, null)))
            .Content.ReadFromJsonAsync<CourtResponse>();
        return new Business(signup!.BusinessId, client, court!.Id);
    }

    private sealed record Business(Guid Id, HttpClient Client, Guid CourtId);
}
