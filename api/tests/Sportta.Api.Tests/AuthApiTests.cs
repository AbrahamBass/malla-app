using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Models;
using Sportta.Api.Controllers;
using Sportta.Api.Infrastructure.Auth;

namespace Sportta.Api.Tests;

public class AuthApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private readonly ApiFactory _api;

    public AuthApiTests(ApiFactory api) => _api = api;

    [Fact]
    public async Task Rejects_a_signup_without_the_platform_key()
    {
        var response = await _api.CreateClient().PostAsJsonAsync("/api/auth/signup", Signup(NewUsername()));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Rejects_a_username_that_is_already_taken()
    {
        var username = NewUsername();
        await SignUp(username);

        var response = await SignUpResponse(username.ToUpperInvariant());

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Rejects_a_wrong_password()
    {
        var username = NewUsername();
        await SignUp(username);

        var response = await _api.CreateClient().PostAsJsonAsync("/api/auth/login", new LoginRequest(username, "wrong-password"));

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Signs_in_the_owner_as_admin()
    {
        var username = NewUsername();
        await SignUp(username);

        var client = await SignedIn(username);
        var profile = await client.GetFromJsonAsync<UserResponse>("/api/auth/me");

        Assert.Equal(new UserResponse("Owner", username, "Admin", "Club"), profile);
    }

    [Fact]
    public async Task Starts_a_fifteen_day_trial_with_the_launch_price_on_signup()
    {
        var created = await SignUp(NewUsername());

        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var subscription = await db.Subscriptions.SingleAsync(s => s.BusinessId == created.BusinessId);
        var events = await db.SubscriptionEvents.Where(e => e.BusinessId == created.BusinessId).ToListAsync();

        Assert.Equal(AccessState.Trial, subscription.AccessAt(DateTimeOffset.UtcNow).State);
        Assert.Equal(SubscriptionTerms.TrialDays, Math.Round((subscription.TrialEndsAt - subscription.CreatedAt).TotalDays));
        Assert.Equal(SubscriptionTerms.DefaultMonthlyPrice, subscription.MonthlyPrice);
        Assert.Equal(SubscriptionEventTypes.TrialStarted, Assert.Single(events).Type);
    }

    [Fact]
    public async Task Identifies_the_business_by_its_agent_token()
    {
        var created = await SignUp(NewUsername());

        var profile = await Agent(created.AgentToken).GetFromJsonAsync<AgentProfileResponse>("/api/agent/me");

        Assert.Equal(created.BusinessId, profile!.BusinessId);
    }

    [Fact]
    public async Task Keeps_the_agent_token_out_of_staff_endpoints()
    {
        var created = await SignUp(NewUsername());

        var response = await Agent(created.AgentToken).GetAsync("/api/courts");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Revokes_the_previous_agent_token_when_regenerating()
    {
        var username = NewUsername();
        var created = await SignUp(username);
        var staff = await SignedIn(username);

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

    private static string NewUsername() => $"user.{Guid.NewGuid():N}"[..20];

    private static SignupRequest Signup(string username) => new("Club", "Owner", username, Password);

    private Task<HttpResponseMessage> SignUpResponse(string username)
    {
        var client = _api.CreateClient();
        client.DefaultRequestHeaders.Add(AuthController.PlatformKeyHeader, ApiFactory.PlatformKey);
        return client.PostAsJsonAsync("/api/auth/signup", Signup(username));
    }

    private async Task<SignupResponse> SignUp(string username) =>
        (await (await SignUpResponse(username)).Content.ReadFromJsonAsync<SignupResponse>())!;

    private async Task<HttpClient> SignedIn(string username)
    {
        var client = _api.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(username, Password));
        var login = await response.Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.AccessToken);
        return client;
    }

    private HttpClient Agent(string token)
    {
        var client = _api.CreateClient();
        client.DefaultRequestHeaders.Add(AgentAuthentication.Header, token);
        return client;
    }
}
