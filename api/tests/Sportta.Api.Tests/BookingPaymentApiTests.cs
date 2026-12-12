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

public class BookingPaymentApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private readonly ApiFactory _api;

    public BookingPaymentApiTests(ApiFactory api) => _api = api;

    [Fact]
    public async Task Shows_the_paid_and_pending_amount_after_a_partial_cash_payment()
    {
        var (client, court) = await BusinessWithCourt();
        var id = await BookTwoHours(client, court);

        var response = await Pay(client, id, "cash", 5000);
        var detail = await Detail(client, id);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(5000, detail.GetProperty("paidAmount").GetInt32());
        Assert.Equal(15000, detail.GetProperty("pendingAmount").GetInt32());
        Assert.Single(detail.GetProperty("payments").EnumerateArray());
    }

    [Fact]
    public async Task Records_the_cash_payment_in_the_cash_report()
    {
        var (client, court) = await BusinessWithCourt();
        var id = await BookTwoHours(client, court);

        await Pay(client, id, "cardTerminal", 7000);
        var page = await client.GetFromJsonAsync<JsonElement>("/api/cash-movements?category=booking");

        Assert.Equal(1, page.GetProperty("total").GetInt32());
        Assert.Equal(7000, page.GetProperty("items")[0].GetProperty("amount").GetInt32());
    }

    [Fact]
    public async Task Refuses_a_payment_above_the_pending_balance()
    {
        var (client, court) = await BusinessWithCourt();
        var id = await BookTwoHours(client, court);
        await Pay(client, id, "cash", 15000);

        var response = await Pay(client, id, "cash", 5001);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData("qr")]
    [InlineData("other")]
    public async Task Refuses_a_method_that_staff_cannot_register(string method)
    {
        var (client, court) = await BusinessWithCourt();
        var id = await BookTwoHours(client, court);

        var response = await Pay(client, id, method, 5000);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Refuses_to_finish_a_booking_that_is_not_fully_paid()
    {
        var (client, court) = await BusinessWithCourt();
        var id = await BookTwoHours(client, court);
        await Pay(client, id, "cash", 5000);
        await MoveToThePast(id);

        var response = await client.PostAsJsonAsync($"/api/bookings/{id}/status", new { status = "completed" });

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Finishes_a_booking_once_every_part_is_paid()
    {
        var (client, court) = await BusinessWithCourt();
        var id = await BookTwoHours(client, court);
        await Pay(client, id, "cash", 5000);
        await Pay(client, id, "cardTerminal", 15000);
        await MoveToThePast(id);

        var response = await client.PostAsJsonAsync($"/api/bookings/{id}/status", new { status = "completed" });

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task Returns_the_qr_of_a_transfer_and_keeps_the_amount_reserved()
    {
        var (client, court) = await BusinessWithCourt();
        await ConfigureGateway(client);
        var id = await BookTwoHours(client, court);

        var transfer = await Pay(client, id, "transfer", 15000);
        var tooMuch = await Pay(client, id, "cash", 5001);
        var detail = await Detail(client, id);

        Assert.Equal(HttpStatusCode.Created, transfer.StatusCode);
        var payment = await transfer.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("data:image/png;base64,AAAA", payment.GetProperty("qr").GetString());
        Assert.Equal("pending", payment.GetProperty("status").GetString());
        Assert.Equal(HttpStatusCode.BadRequest, tooMuch.StatusCode);
        Assert.Equal(0, detail.GetProperty("paidAmount").GetInt32());
    }

    [Fact]
    public async Task Counts_a_transfer_once_the_customer_has_paid_it()
    {
        var (client, court) = await BusinessWithCourt();
        await ConfigureGateway(client);
        var id = await BookTwoHours(client, court);
        await Pay(client, id, "transfer", 20000);

        _api.Factus.MarkPaid(_api.Factus.References.Single());
        using (var scope = _api.Services.CreateScope())
            await SettleAsync(scope, id);
        var detail = await Detail(client, id);

        Assert.Equal(20000, detail.GetProperty("paidAmount").GetInt32());
        Assert.Equal(0, detail.GetProperty("pendingAmount").GetInt32());
    }

    [Fact]
    public async Task Refuses_a_transfer_when_the_gateway_is_not_configured()
    {
        var (client, court) = await BusinessWithCourt();
        var id = await BookTwoHours(client, court);

        var response = await Pay(client, id, "transfer", 10000);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Refuses_a_transfer_below_the_minimum_without_calling_the_provider()
    {
        var (client, court) = await BusinessWithCourt();
        await ConfigureGateway(client);
        var id = await BookTwoHours(client, court);

        var charged = _api.Factus.References.Count;

        var response = await Pay(client, id, "transfer", 3000);
        var detail = await Detail(client, id);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal(charged, _api.Factus.References.Count);
        Assert.Empty(detail.GetProperty("payments").EnumerateArray());
    }

    [Fact]
    public async Task Reports_a_provider_failure_without_counting_the_payment()
    {
        var (client, court) = await BusinessWithCourt();
        await ConfigureGateway(client);
        var id = await BookTwoHours(client, court);
        _api.Factus.IsDown = true;

        var response = await Pay(client, id, "transfer", 10000);
        _api.Factus.IsDown = false;
        var detail = await Detail(client, id);

        Assert.Equal(HttpStatusCode.BadGateway, response.StatusCode);
        Assert.Empty(detail.GetProperty("payments").EnumerateArray());
    }

    [Fact]
    public async Task Searches_customers_by_name_or_phone_with_paging()
    {
        var (client, court) = await BusinessWithCourt();
        await Book(client, court, 10, 11, "María Pérez", "300 111 2222");
        await Book(client, court, 11, 12, "Mario Gómez", "301 999 8888");
        await Book(client, court, 12, 13, "Luis Díaz", "302 555 0000");

        var byName = await client.GetFromJsonAsync<JsonElement>("/api/customers?search=mari");
        var byAccent = await client.GetFromJsonAsync<JsonElement>("/api/customers?search=maría");
        var byPhone = await client.GetFromJsonAsync<JsonElement>("/api/customers?search=9998");
        var paged = await client.GetFromJsonAsync<JsonElement>("/api/customers?page=2&pageSize=2");

        Assert.Equal(2, byName.GetProperty("total").GetInt32());
        Assert.Equal(1, byAccent.GetProperty("total").GetInt32());
        Assert.Equal("Mario Gómez", byPhone.GetProperty("items")[0].GetProperty("fullName").GetString());
        Assert.Equal(3, paged.GetProperty("total").GetInt32());
        Assert.Single(paged.GetProperty("items").EnumerateArray());
    }

    [Fact]
    public async Task Does_not_search_customers_of_other_businesses()
    {
        var (mine, court) = await BusinessWithCourt();
        var (other, otherCourt) = await BusinessWithCourt();
        await Book(mine, court, 10, 11, "Ana Torres", "300 000 0001");
        await Book(other, otherCourt, 10, 11, "Ana Rojas", "300 000 0002");

        var found = await mine.GetFromJsonAsync<JsonElement>("/api/customers?search=ana");

        Assert.Equal(1, found.GetProperty("total").GetInt32());
    }

    private async Task SettleAsync(IServiceScope scope, Guid bookingId)
    {
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var payment = await db.BookingPayments.IgnoreQueryFilters().SingleAsync(p => p.BookingId == bookingId);
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Use(payment.BusinessId);
        await scope.ServiceProvider.GetRequiredService<Sportta.Api.Services.PaymentSettlement>()
            .VerifyAsync(new Sportta.Api.Services.VerifyPayment(payment.Id, false), CancellationToken.None);
    }

    private async Task MoveToThePast(Guid id)
    {
        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var booking = await db.Bookings.IgnoreQueryFilters().SingleAsync(b => b.Id == id);
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Use(booking.BusinessId);
        booking.Date = new DateOnly(2020, 1, 1);
        await db.SaveChangesAsync();
    }

    private static Task<HttpResponseMessage> Pay(HttpClient client, Guid id, string method, int amount) =>
        Post(client, $"/api/bookings/{id}/payments", new { method, amount });

    private static Task<JsonElement> Detail(HttpClient client, Guid id) =>
        client.GetFromJsonAsync<JsonElement>($"/api/bookings/{id}");

    private static async Task ConfigureGateway(HttpClient client) =>
        await client.PutAsJsonAsync("/api/payment-gateway", new GatewayRequest("club@example.com", "secret"));

    private static async Task<Guid> BookTwoHours(HttpClient client, Guid court)
    {
        var created = await (await Book(client, court, 10, 12, "Player", "300 123 4567")).Content.ReadFromJsonAsync<JsonElement>();
        return created.GetProperty("id").GetGuid();
    }

    private static string Day() => DateTime.UtcNow.AddHours(-5).AddDays(2).ToString("yyyy-MM-dd");

    private static Task<HttpResponseMessage> Book(HttpClient client, Guid courtId, int start, int end, string name, string phone) =>
        Post(client, "/api/bookings", new
        {
            courtId,
            date = Day(),
            startHour = start,
            endHour = end,
            customerName = name,
            customerPhone = phone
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
        var court = await (await Post(client, "/api/courts", new CourtRequest("Cancha", "Pádel", 10_000, null)))
            .Content.ReadFromJsonAsync<CourtResponse>();
        return (client, court!.Id);
    }
}
