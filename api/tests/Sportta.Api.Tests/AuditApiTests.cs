using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Controllers;
using Sportta.Api.Infrastructure.Idempotency;

namespace Sportta.Api.Tests;

public class AuditApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private const string SecretCustomerName = "Zoraida Confidencial";
    private const string SecretPhone = "3105559999";
    private readonly ApiFactory _api;

    public AuditApiTests(ApiFactory api) => _api = api;

    [Fact]
    public async Task Records_who_created_a_booking_and_its_status()
    {
        var business = await NewBusiness();
        var id = await Book(business);

        var page = await Audit(business.Client, $"entityType=Booking&entityId={id}");

        var created = page.GetProperty("items").EnumerateArray().Single();
        Assert.Equal("Booking.created", created.GetProperty("action").GetString());
        Assert.Contains("Status=Confirmed", created.GetProperty("detail").GetString());
        Assert.Equal("Owner", created.GetProperty("employeeName").GetString());
        Assert.False(string.IsNullOrEmpty(created.GetProperty("correlationId").GetString()));
    }

    [Fact]
    public async Task Records_a_status_change_with_the_previous_and_the_new_value()
    {
        var business = await NewBusiness();
        var id = await Book(business);

        await business.Client.PostAsJsonAsync($"/api/bookings/{id}/status", new { status = "cancelled" });
        var page = await Audit(business.Client, $"entityId={id}&action=Booking.updated");

        var detail = page.GetProperty("items")[0].GetProperty("detail").GetString();
        Assert.Contains("Status: Confirmed -> Cancelled", detail);
    }

    [Fact]
    public async Task Records_a_payment_and_its_cash_movement()
    {
        var business = await NewBusiness();
        var id = await Book(business);

        await Post(business.Client, $"/api/bookings/{id}/payments", new { method = "cash", amount = 5000 });
        var payments = await Audit(business.Client, "entityType=BookingPayment");
        var cash = await Audit(business.Client, "entityType=CashMovement");

        Assert.Contains("Amount=5000", payments.GetProperty("items")[0].GetProperty("detail").GetString());
        Assert.Equal(1, cash.GetProperty("total").GetInt32());
    }

    [Fact]
    public async Task Does_not_store_personal_data_or_secrets()
    {
        var business = await NewBusiness();
        await Book(business);

        var everything = await business.Client.GetStringAsync("/api/audit?pageSize=100");

        Assert.DoesNotContain(SecretCustomerName, everything);
        Assert.DoesNotContain(SecretPhone, everything);
        Assert.DoesNotContain(Password, everything);
        Assert.DoesNotContain("PasswordHash", everything);
    }

    [Fact]
    public async Task Pages_and_filters_the_events()
    {
        var business = await NewBusiness();
        await Book(business);

        var first = await Audit(business.Client, "pageSize=2&page=1");
        var second = await Audit(business.Client, "pageSize=2&page=2");
        var none = await Audit(business.Client, "action=Court.deleted");

        Assert.True(first.GetProperty("total").GetInt32() > 2);
        Assert.Equal(2, first.GetProperty("items").GetArrayLength());
        Assert.NotEqual(
            first.GetProperty("items")[0].GetProperty("id").GetString(),
            second.GetProperty("items")[0].GetProperty("id").GetString());
        Assert.Equal(0, none.GetProperty("total").GetInt32());
    }

    [Fact]
    public async Task Keeps_the_events_of_each_business_apart()
    {
        var mine = await NewBusiness();
        var other = await NewBusiness();
        await Book(other);

        var page = await Audit(mine.Client, "entityType=Booking");

        Assert.Equal(0, page.GetProperty("total").GetInt32());
    }

    [Fact]
    public async Task Allows_only_administrators_to_read_the_audit_trail()
    {
        var business = await NewBusiness();
        var receptionist = _api.ClientFor(business.Id, "Receptionist");

        var response = await receptionist.GetAsync("/api/audit");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    private async Task<JsonElement> Audit(HttpClient client, string query) =>
        await client.GetFromJsonAsync<JsonElement>($"/api/audit?{query}");

    private static async Task<Guid> Book(Business business)
    {
        var response = await Post(business.Client, "/api/bookings", new
        {
            courtId = business.CourtId,
            date = DateTime.UtcNow.AddHours(-5).AddDays(2).ToString("yyyy-MM-dd"),
            startHour = 10,
            endHour = 12,
            customerName = SecretCustomerName,
            customerPhone = SecretPhone
        });
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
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
