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
using Sportta.Api.Models;

namespace Sportta.Api.Tests;

public class PostgresApiFactory : ApiFactory
{
    protected override bool RunsJobs => true;

    protected override void ConfigureDatabase(IServiceCollection services) =>
        services.AddDbContext<AppDbContext>(options =>
            DatabaseSetup.Configure(options, Environment.GetEnvironmentVariable(PostgresFactAttribute.Variable)));
}

public class PostgresFlowTests
{
    private const string Password = "a-long-test-password";
    private static readonly TimeSpan JobDeadline = TimeSpan.FromSeconds(20);

    [PostgresFact]
    public async Task Accepts_a_single_booking_when_the_same_hour_is_requested_at_once()
    {
        await using var api = new PostgresApiFactory();
        var (client, court) = await BusinessWithCourt(api);

        var responses = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ => Book(client, court)));

        Assert.Single(responses, r => r.StatusCode == HttpStatusCode.Created);
        Assert.All(responses.Where(r => r.StatusCode != HttpStatusCode.Created),
            r => Assert.Equal(HttpStatusCode.Conflict, r.StatusCode));
    }

    [PostgresFact]
    public async Task Runs_a_queued_job_until_it_is_marked_dead_or_done()
    {
        await using var api = new PostgresApiFactory();
        api.CreateClient();
        using var scope = api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var job = new BackgroundJob { Type = "unknown", Payload = "{}", MaxAttempts = 1 };
        db.BackgroundJobs.Add(job);
        await db.SaveChangesAsync();
        var deadline = DateTime.UtcNow.Add(JobDeadline);
        var status = JobStatus.Pending;

        while (status != JobStatus.Dead && DateTime.UtcNow < deadline)
        {
            await Task.Delay(500);
            status = await db.BackgroundJobs.AsNoTracking().Where(j => j.Id == job.Id).Select(j => j.Status).SingleAsync();
        }

        Assert.Equal(JobStatus.Dead, status);
    }

    private static Task<HttpResponseMessage> Book(HttpClient client, Guid courtId) =>
        Post(client, "/api/bookings", new
        {
            courtId,
            date = DateTime.UtcNow.AddHours(-5).AddDays(2).ToString("yyyy-MM-dd"),
            startHour = 10,
            endHour = 11,
            customerName = "Player",
            customerPhone = "3001234567"
        });

    private static Task<HttpResponseMessage> Post<T>(HttpClient client, string url, T body)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, url) { Content = JsonContent.Create(body) };
        request.Headers.Add(IdempotencyFilter.Header, Guid.NewGuid().ToString());
        return client.SendAsync(request);
    }

    private static async Task<(HttpClient Client, Guid CourtId)> BusinessWithCourt(ApiFactory api)
    {
        var username = $"user.{Guid.NewGuid():N}"[..20];
        var client = api.CreateClient();
        client.DefaultRequestHeaders.Add(AuthController.PlatformKeyHeader, ApiFactory.PlatformKey);
        (await client.PostAsJsonAsync("/api/auth/signup", new SignupRequest("Club", "Owner", username, Password)))
            .EnsureSuccessStatusCode();
        var login = await (await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(username, Password)))
            .Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.AccessToken);
        var court = await (await Post(client, "/api/courts", new CourtRequest("Cancha", "Pádel", 1000, null)))
            .Content.ReadFromJsonAsync<JsonElement>();
        return (client, court.GetProperty("id").GetGuid());
    }
}
