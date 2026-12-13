using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Models;

namespace Sportta.Api.Tests;

public class AuthApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private readonly ApiFactory _api;

    public AuthApiTests(ApiFactory api) => _api = api;

    [Fact]
    public async Task Offers_no_public_signup()
    {
        var client = _api.CreateClient();
        client.DefaultRequestHeaders.Add("X-Platform-Key", "any-key");

        var response = await client.PostAsJsonAsync("/api/auth/signup", new { });

        Assert.False(response.IsSuccessStatusCode);
    }

    [Fact]
    public async Task Rejects_a_wrong_password()
    {
        var username = NewUsername();
        await _api.CreateBusinessAsync(username, Password);

        var response = await _api.CreateClient().PostAsJsonAsync("/api/auth/login", new LoginRequest(username, "wrong-password"));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Rejects_an_unknown_user()
    {
        var response = await _api.CreateClient().PostAsJsonAsync("/api/auth/login", new LoginRequest("nobody.here", Password));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Signs_in_the_owner_as_admin()
    {
        var username = NewUsername();
        await _api.CreateBusinessAsync(username, Password);

        var client = await _api.SignedInAsync(username, Password);
        var profile = await client.GetFromJsonAsync<UserResponse>("/api/auth/me");

        Assert.Equal(new UserResponse("Owner", username, "Admin", "Club", false), profile);
    }

    [Fact]
    public async Task Identifies_the_business_by_its_agent_token()
    {
        var created = await _api.CreateBusinessAsync(NewUsername(), Password);

        var profile = await Agent(created.AgentToken).GetFromJsonAsync<AgentProfileResponse>("/api/agent/me");

        Assert.Equal(created.BusinessId, profile!.BusinessId);
    }

    [Fact]
    public async Task Keeps_the_agent_token_out_of_staff_endpoints()
    {
        var created = await _api.CreateBusinessAsync(NewUsername(), Password);

        var response = await Agent(created.AgentToken).GetAsync("/api/courts");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Revokes_the_previous_agent_token_when_regenerating()
    {
        var username = NewUsername();
        var created = await _api.CreateBusinessAsync(username, Password);
        var staff = await _api.SignedInAsync(username, Password);

        var response = await staff.PostAsync("/api/agent-token", null);
        var replacement = await response.Content.ReadFromJsonAsync<AgentTokenResponse>();

        Assert.Equal(HttpStatusCode.Unauthorized, (await Agent(created.AgentToken).GetAsync("/api/agent/me")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Agent(replacement!.Token).GetAsync("/api/agent/me")).StatusCode);
    }

    [Fact]
    public async Task Forbids_a_receptionist_from_managing_the_agent_token()
    {
        var response = await _api.ClientFor(Guid.NewGuid(), "Receptionist").PostAsync("/api/agent-token", null);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Changes_the_password_and_stops_accepting_the_old_one()
    {
        var username = NewUsername();
        await _api.CreateBusinessAsync(username, Password);
        var staff = await _api.SignedInAsync(username, Password);

        var response = await staff.PostAsJsonAsync("/api/auth/password", new ChangePasswordRequest(Password, "another-long-password"));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, await LoginStatus(username, Password));
        Assert.Equal(HttpStatusCode.OK, await LoginStatus(username, "another-long-password"));
    }

    [Fact]
    public async Task Refuses_to_change_the_password_with_a_wrong_current_one()
    {
        var username = NewUsername();
        await _api.CreateBusinessAsync(username, Password);
        var staff = await _api.SignedInAsync(username, Password);

        var response = await staff.PostAsJsonAsync("/api/auth/password", new ChangePasswordRequest("not-the-password", "another-long-password"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(HttpStatusCode.OK, await LoginStatus(username, Password));
    }

    [Fact]
    public async Task Refuses_a_new_password_that_is_too_short()
    {
        var username = NewUsername();
        await _api.CreateBusinessAsync(username, Password);
        var staff = await _api.SignedInAsync(username, Password);

        var response = await staff.PostAsJsonAsync("/api/auth/password", new ChangePasswordRequest(Password, "short"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Starts_a_fifteen_day_trial_with_the_launch_price()
    {
        var created = await _api.CreateBusinessAsync(NewUsername(), Password);

        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var subscription = await db.Subscriptions.SingleAsync(s => s.BusinessId == created.BusinessId);
        var events = await db.SubscriptionEvents.Where(e => e.BusinessId == created.BusinessId).ToListAsync();

        Assert.Equal(AccessState.Trial, subscription.AccessAt(DateTimeOffset.UtcNow).State);
        Assert.Equal(SubscriptionTerms.TrialDays, Math.Round((subscription.TrialEndsAt - subscription.CreatedAt).TotalDays));
        Assert.Equal(SubscriptionTerms.DefaultMonthlyPrice, subscription.MonthlyPrice);
        Assert.Equal(SubscriptionEventTypes.TrialStarted, Assert.Single(events).Type);
    }

    private static string NewUsername() => $"user.{Guid.NewGuid():N}"[..20];

    private async Task<HttpStatusCode> LoginStatus(string username, string password) =>
        (await _api.CreateClient().PostAsJsonAsync("/api/auth/login", new LoginRequest(username, password))).StatusCode;

    private HttpClient Agent(string token)
    {
        var client = _api.CreateClient();
        client.DefaultRequestHeaders.Add(AgentAuthentication.Header, token);
        return client;
    }
}
