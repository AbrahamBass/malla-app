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
using Sportta.Api.Infrastructure.Tenancy;

namespace Sportta.Api.Tests;

public class BookingApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private readonly ApiFactory _api;

    public BookingApiTests(ApiFactory api) => _api = api;

    [Fact]
    public async Task Books_a_free_hour_and_removes_it_from_the_free_ones()
    {
        var (client, court) = await BusinessWithCourt();

        var response = await Book(client, court, 10, 12);
        var free = await FreeHours(client);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.DoesNotContain(10, free);
        Assert.DoesNotContain(11, free);
        Assert.Contains(12, free);
    }

    [Fact]
    public async Task Rejects_an_overlapping_booking()
    {
        var (client, court) = await BusinessWithCourt();
        await Book(client, court, 10, 12);

        var response = await Book(client, court, 11, 13);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Frees_the_hours_of_a_cancelled_booking()
    {
        var (client, court) = await BusinessWithCourt();
        var booking = await (await Book(client, court, 10, 11)).Content.ReadFromJsonAsync<JsonElement>();

        await client.PostAsJsonAsync($"/api/bookings/{booking.GetProperty("id").GetString()}/status", new { status = "cancelled" });

        Assert.Contains(10, await FreeHours(client));
    }

    [Fact]
    public async Task Refuses_a_payment_above_the_total()
    {
        var (client, court) = await BusinessWithCourt();

        var response = await Book(client, court, 10, 11, new { method = "cash", amount = 5000 });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(400)]
    public async Task Offers_no_hours_outside_the_allowed_dates(int daysAhead)
    {
        var (client, _) = await BusinessWithCourt();

        Assert.Empty(await FreeHours(client, daysAhead));
    }

    [Theory]
    [InlineData("completed")]
    [InlineData("noShow")]
    public async Task Refuses_to_record_attendance_before_the_booking_starts(string status)
    {
        var (client, court) = await BusinessWithCourt();
        var booking = await (await Book(client, court, 10, 11)).Content.ReadFromJsonAsync<JsonElement>();

        var response = await client.PostAsJsonAsync($"/api/bookings/{booking.GetProperty("id").GetString()}/status", new { status });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Completes_a_confirmed_booking_that_already_started()
    {
        var (client, court) = await BusinessWithCourt();
        var created = await (await Book(client, court, 10, 11, new { method = "cash", amount = 1000 })).Content.ReadFromJsonAsync<JsonElement>();
        var id = created.GetProperty("id").GetGuid();
        using (var scope = _api.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var booking = await db.Bookings.IgnoreQueryFilters().SingleAsync(b => b.Id == id);
            scope.ServiceProvider.GetRequiredService<ITenantContext>().Use(booking.BusinessId);
            booking.Date = new DateOnly(2020, 1, 1);
            await db.SaveChangesAsync();
        }

        var response = await client.PostAsJsonAsync($"/api/bookings/{id}/status", new { status = "completed" });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    private static string Day(int daysAhead) => DateTime.UtcNow.AddHours(-5).AddDays(daysAhead).ToString("yyyy-MM-dd");

    private static async Task<List<int>> FreeHours(HttpClient client, int daysAhead = 2)
    {
        var courts = await client.GetFromJsonAsync<JsonElement>($"/api/bookings/free-hours?date={Day(daysAhead)}");
        return [.. courts[0].GetProperty("hours").EnumerateArray().Select(h => h.GetProperty("hour").GetInt32())];
    }

    private static Task<HttpResponseMessage> Book(HttpClient client, Guid courtId, int start, int end, object? payment = null) =>
        Post(client, "/api/bookings", new
        {
            courtId,
            date = Day(2),
            startHour = start,
            endHour = end,
            customerName = "Player",
            customerPhone = "300 123 4567",
            payment
        });

    private static Task<HttpResponseMessage> Post<T>(HttpClient client, string url, T body)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, url) { Content = JsonContent.Create(body) };
        request.Headers.Add(IdempotencyFilter.Header, Guid.NewGuid().ToString());
        return client.SendAsync(request);
    }

    private async Task<(HttpClient Client, Guid CourtId)> BusinessWithCourt()
    {
        var username = $"user.{Guid.NewGuid():N}"[..20];
        var client = _api.CreateClient();
        client.DefaultRequestHeaders.Add(AuthController.PlatformKeyHeader, ApiFactory.PlatformKey);
        await client.PostAsJsonAsync("/api/auth/signup", new SignupRequest("Club", "Owner", username, Password));
        var login = await (await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(username, Password)))
            .Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.AccessToken);
        await client.PutAsJsonAsync("/api/availability/schedule", new
        {
            maxDaysAhead = 30,
            week = new[] { "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday" }
                .Select(weekday => new { weekday, isActive = true, opensAt = "08:00", closesAt = "22:00" })
        });
        var court = await (await Post(client, "/api/courts", new CourtRequest("Cancha", "Pádel", 1000, null)))
            .Content.ReadFromJsonAsync<CourtResponse>();
        return (client, court!.Id);
    }
}
