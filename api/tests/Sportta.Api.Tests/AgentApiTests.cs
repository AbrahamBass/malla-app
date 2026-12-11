using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Sportta.Api.Contracts;
using Sportta.Api.Controllers;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Models;

namespace Sportta.Api.Tests;

public class AgentApiTests : IDisposable
{
    private const string Password = "a-long-test-password";
    private const string Phone = "3001234567";
    private readonly ApiFactory _api = new();

    public void Dispose() => _api.Dispose();

    [Fact]
    public async Task Holds_the_hour_and_returns_a_qr_when_the_court_asks_for_an_advance()
    {
        var club = await NewClub(advance: 50);

        var booking = await Json(await Book(club));

        Assert.Equal("pending", booking.GetProperty("status").GetString());
        Assert.Equal(25000, booking.GetProperty("payment").GetProperty("amount").GetInt32());
        Assert.StartsWith("data:image/png", booking.GetProperty("payment").GetProperty("qr").GetString());
        Assert.Equal(HttpStatusCode.Conflict, (await Book(club)).StatusCode);
    }

    [Fact]
    public async Task Releases_the_hour_when_the_charge_cannot_be_created()
    {
        var club = await NewClub(advance: 50);
        _api.Factus.IsDown = true;
        var failed = await Book(club);
        _api.Factus.IsDown = false;

        var retried = await Book(club);

        Assert.Equal(HttpStatusCode.BadGateway, failed.StatusCode);
        Assert.Equal(HttpStatusCode.Created, retried.StatusCode);
    }

    [Fact]
    public async Task Rejects_a_webhook_with_a_wrong_key()
    {
        var club = await NewClub(advance: 50);

        var response = await _api.CreateClient().PostAsJsonAsync(
            $"/api/webhooks/factus/{club.BusinessId}?key=wrong", new { data = new { reference_code = "x" } });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Records_the_income_once_when_the_payment_is_notified_twice()
    {
        var club = await NewClub(advance: 50);
        var booking = await Json(await Book(club));
        var reference = Assert.Single(_api.Factus.References);
        _api.Factus.MarkPaid(reference);
        var anonymous = _api.CreateClient();

        await anonymous.PostAsJsonAsync(club.WebhookPath, new { data = new { reference_code = reference } });
        await anonymous.PostAsJsonAsync(club.WebhookPath, new { data = new { reference_code = reference } });
        await RunJobs();

        var movements = await club.Staff.GetFromJsonAsync<JsonElement>("/api/cash-movements");
        var paid = await Json(await club.Agent.GetAsync($"/api/agent/bookings/{booking.GetProperty("id").GetString()}"));
        Assert.Equal(1, movements.GetProperty("total").GetInt32());
        Assert.Equal("paid", paid.GetProperty("payment").GetProperty("status").GetString());
    }

    [Fact]
    public async Task Lets_only_the_customer_confirm_a_booking()
    {
        var club = await NewClub(advance: null);
        var id = (await Json(await Book(club))).GetProperty("id").GetString();

        var stranger = await club.Agent.PostAsJsonAsync($"/api/agent/bookings/{id}/confirm", new PhoneRequest("3110000000"));
        var owner = await club.Agent.PostAsJsonAsync($"/api/agent/bookings/{id}/confirm", new PhoneRequest(Phone));

        Assert.Equal(HttpStatusCode.NotFound, stranger.StatusCode);
        Assert.Equal("confirmed", (await Json(owner)).GetProperty("status").GetString());
    }

    [Fact]
    public async Task Keeps_staff_tokens_out_of_the_agent_endpoints()
    {
        var club = await NewClub(advance: null);

        var response = await club.Staff.GetAsync($"/api/agent/availability?date={Tomorrow()}");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    private static string Tomorrow() => DateTime.UtcNow.AddHours(-5).AddDays(2).ToString("yyyy-MM-dd");

    private static Task<HttpResponseMessage> Book(Club club) =>
        Post(club.Agent, "/api/agent/bookings", new
        {
            courtId = club.CourtId,
            date = Tomorrow(),
            startHour = 10,
            endHour = 11,
            customerPhone = Phone,
            customerName = "Player"
        });

    private static Task<HttpResponseMessage> Post<T>(HttpClient client, string url, T body)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, url) { Content = JsonContent.Create(body) };
        request.Headers.Add(IdempotencyFilter.Header, Guid.NewGuid().ToString());
        return client.SendAsync(request);
    }

    private static async Task<JsonElement> Json(HttpResponseMessage response)
    {
        response.EnsureSuccessStatusCode();
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    private async Task RunJobs()
    {
        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var runner = _api.Services.GetRequiredService<JobRunner>();
        foreach (var job in await db.BackgroundJobs.Where(j => j.Status == JobStatus.Pending).ToListAsync())
        {
            await runner.RunAsync(job, default);
            Assert.Equal(JobStatus.Succeeded, job.Status);
        }
    }

    private async Task<Club> NewClub(int? advance)
    {
        var username = $"user.{Guid.NewGuid():N}"[..20];
        var staff = _api.CreateClient();
        staff.DefaultRequestHeaders.Add(AuthController.PlatformKeyHeader, ApiFactory.PlatformKey);
        var signup = await (await staff.PostAsJsonAsync("/api/auth/signup", new SignupRequest("Club", "Owner", username, Password)))
            .Content.ReadFromJsonAsync<SignupResponse>();
        var login = await (await staff.PostAsJsonAsync("/api/auth/login", new LoginRequest(username, Password)))
            .Content.ReadFromJsonAsync<LoginResponse>();
        staff.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.AccessToken);
        await staff.PutAsJsonAsync("/api/availability/schedule", new
        {
            maxDaysAhead = 30,
            week = new[] { "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday" }
                .Select(weekday => new { weekday, isActive = true, opensAt = "08:00", closesAt = "22:00" })
        });
        var gateway = await Json(await staff.PutAsJsonAsync("/api/payment-gateway", new GatewayRequest("club@example.com", "secret")));
        Guid? policyId = advance is { } percentage
            ? (await (await Post(staff, "/api/payment-policies", new PaymentPolicyRequest("Anticipo", percentage)))
                .Content.ReadFromJsonAsync<PaymentPolicyResponse>())!.Id
            : null;
        var court = await (await Post(staff, "/api/courts", new CourtRequest("Cancha", "Pádel", 50000, policyId)))
            .Content.ReadFromJsonAsync<CourtResponse>();
        var agent = _api.CreateClient();
        agent.DefaultRequestHeaders.Add(AgentAuthentication.Header, signup!.AgentToken);
        var webhook = new Uri(gateway.GetProperty("webhookUrl").GetString()!).PathAndQuery;
        return new Club(signup.BusinessId, court!.Id, staff, agent, webhook);
    }

    private record Club(Guid BusinessId, Guid CourtId, HttpClient Staff, HttpClient Agent, string WebhookPath);
}
