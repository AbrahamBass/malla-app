using System.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;

namespace Sportta.Api.Tests;

public class ResponseTimeFixture : IAsyncLifetime
{
    private const int Courts = 20;
    private const int BookedDays = 30;

    public ApiFactory Api { get; } = new();
    public HttpClient Staff { get; private set; } = null!;
    public HttpClient Agent { get; private set; } = null!;
    public static DateOnly Today => DateOnly.FromDateTime(DateTime.UtcNow.AddHours(-5));

    public async Task InitializeAsync()
    {
        var secret = AgentSecrets.Create();
        var business = new Business { Name = "Load", AgentTokenHash = secret.Hash, AgentTokenPrefix = secret.Prefix };
        using var scope = Api.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Use(business.Id);
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.Businesses.Add(business);
        Seed(db);
        await db.SaveChangesAsync();
        Staff = Api.ClientFor(business.Id);
        Agent = Api.CreateClient();
        Agent.DefaultRequestHeaders.Add(AgentAuthentication.Header, secret.Token);
    }

    public Task DisposeAsync() => Api.DisposeAsync().AsTask();

    private static void Seed(AppDbContext db)
    {
        var customer = new Customer { FullName = "Player", Phone = "3000000000" };
        db.Customers.Add(customer);
        for (var number = 0; number < Courts; number++)
        {
            var court = new Court { Name = $"Court {number}", Category = "Padel", PricePerHour = 50000 };
            db.Courts.Add(court);
            db.Bookings.AddRange(Enumerable.Range(0, BookedDays).Select(day => new Booking
            {
                CourtId = court.Id,
                CustomerId = customer.Id,
                Date = Today.AddDays(day),
                StartHour = 10,
                EndHour = 12,
                Status = BookingStatus.Confirmed
            }));
            db.CashMovements.Add(new CashMovement { Date = Today, Concept = "Water", Amount = 100 });
        }
    }
}

public class ResponseTimeTests(ResponseTimeFixture fixture) : IClassFixture<ResponseTimeFixture>
{
    private static readonly TimeSpan Budget = TimeSpan.FromMilliseconds(500);

    [Theory]
    [InlineData("/api/courts")]
    [InlineData("/api/availability")]
    [InlineData("/api/rates")]
    [InlineData("/api/cash-movements")]
    [InlineData("/api/bookings?from={today}&to={later}")]
    [InlineData("/api/bookings/free-hours?date={tomorrow}")]
    public Task Answers_staff_reads_within_the_time_budget(string url) => AssertWithinBudget(fixture.Staff, url);

    [Fact]
    public Task Answers_the_agent_availability_within_the_time_budget() =>
        AssertWithinBudget(fixture.Agent, "/api/agent/availability?date={tomorrow}");

    private static async Task AssertWithinBudget(HttpClient client, string template)
    {
        var today = ResponseTimeFixture.Today;
        var url = template
            .Replace("{today}", $"{today:yyyy-MM-dd}")
            .Replace("{tomorrow}", $"{today.AddDays(1):yyyy-MM-dd}")
            .Replace("{later}", $"{today.AddDays(30):yyyy-MM-dd}");
        (await client.GetAsync(url)).EnsureSuccessStatusCode();
        var watch = Stopwatch.StartNew();

        var response = await client.GetAsync(url);

        response.EnsureSuccessStatusCode();
        Assert.True(watch.Elapsed < Budget, $"{url} took {watch.ElapsedMilliseconds} ms");
    }
}
