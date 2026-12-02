using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Controllers;
using Sportta.Api.Infrastructure.Idempotency;

namespace Sportta.Api.Tests;

public class SettingsApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private readonly ApiFactory _api;

    public SettingsApiTests(ApiFactory api) => _api = api;

    [Fact]
    public async Task Starts_a_business_with_the_default_week()
    {
        var admin = await NewAdmin();

        var week = (await Json(await admin.GetAsync("/api/availability"))).GetProperty("week");

        Assert.Equal("monday", week[0].GetProperty("weekday").GetString());
        Assert.Equal("08:00", week[0].GetProperty("opensAt").GetString());
        Assert.False(week[6].GetProperty("isActive").GetBoolean());
    }

    [Fact]
    public async Task Replaces_the_ranges_of_a_date_blocked_all_day()
    {
        var admin = await NewAdmin();
        await admin.PostAsJsonAsync("/api/availability/exceptions", new { dates = new[] { "2999-01-01" }, from = "10:00", to = "12:00" });

        var response = await admin.PostAsJsonAsync("/api/availability/exceptions", new { dates = new[] { "2999-01-01" } });
        var exceptions = (await Json(response)).GetProperty("exceptions");

        Assert.Equal(1, exceptions.GetArrayLength());
        Assert.Equal(JsonValueKind.Null, exceptions[0].GetProperty("from").ValueKind);
    }

    [Theory]
    [InlineData("19:00", "21:00", HttpStatusCode.Conflict)]
    [InlineData("20:00", "22:00", HttpStatusCode.OK)]
    public async Task Allows_rates_that_only_touch(string from, string to, HttpStatusCode expected)
    {
        var admin = await NewAdmin();
        await AddRate(admin, "18:00", "20:00");

        var response = await AddRate(admin, from, to);

        Assert.Equal(expected, response.StatusCode);
    }

    [Fact]
    public async Task Removes_a_rate_by_its_target_and_range()
    {
        var admin = await NewAdmin();
        await AddRate(admin, "18:00", "20:00");

        var response = await admin.DeleteAsync("/api/rates?weekday=Monday&from=18:00&to=20:00");

        Assert.Equal(0, (await Json(response)).GetArrayLength());
    }

    [Fact]
    public async Task Cuts_the_access_of_a_removed_employee()
    {
        var admin = await NewAdmin();
        var username = NewUsername();
        var created = await admin.PostAsJsonAsync("/api/employees", new EmployeeRequest("Ana", username, Password, "Receptionist"));
        var employee = await created.Content.ReadFromJsonAsync<EmployeeResponse>();
        var receptionist = await SignedIn(username);

        await admin.DeleteAsync($"/api/employees/{employee!.Id}");

        Assert.Equal(HttpStatusCode.Unauthorized, (await receptionist.GetAsync("/api/courts")).StatusCode);
    }

    [Fact]
    public async Task Keeps_a_policy_that_a_court_uses()
    {
        var admin = await NewAdmin();
        var policy = await (await Post(admin, "/api/payment-policies", new PaymentPolicyRequest("Anticipo", 50)))
            .Content.ReadFromJsonAsync<PaymentPolicyResponse>();
        await Post(admin, "/api/courts", new CourtRequest("Cancha", "Pádel", 1000, policy!.Id));

        var response = await admin.DeleteAsync($"/api/payment-policies/{policy.Id}");

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    private static Task<HttpResponseMessage> AddRate(HttpClient client, string from, string to) =>
        Post(client, "/api/rates", new { weekdays = new[] { "monday" }, from, to, pricePerHour = 90000 });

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

    private static string NewUsername() => $"user.{Guid.NewGuid():N}"[..20];

    private async Task<HttpClient> NewAdmin()
    {
        var username = NewUsername();
        var client = _api.CreateClient();
        client.DefaultRequestHeaders.Add(AuthController.PlatformKeyHeader, ApiFactory.PlatformKey);
        await client.PostAsJsonAsync("/api/auth/signup", new SignupRequest("Club", "Owner", username, Password));
        return await SignedIn(username);
    }

    private async Task<HttpClient> SignedIn(string username)
    {
        var client = _api.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(username, Password));
        var login = await response.Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.AccessToken);
        return client;
    }
}
