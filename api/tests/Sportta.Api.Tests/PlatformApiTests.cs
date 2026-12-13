using System.Net;
using System.Net.Http.Json;
using Microsoft.Extensions.DependencyInjection;
using Sportta.Api.Contracts;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Tests;

public class PlatformApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private readonly ApiFactory _api;

    public PlatformApiTests(ApiFactory api) => _api = api;

    [Fact]
    public async Task Rejects_anonymous_callers()
    {
        var response = await _api.CreateClient().GetAsync("/api/platform/businesses");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [InlineData("Admin")]
    [InlineData("Receptionist")]
    public async Task Forbids_business_staff(string role)
    {
        var response = await _api.ClientFor(Guid.NewGuid(), role).GetAsync("/api/platform/businesses");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Signs_in_the_platform_owner_with_the_platform_role()
    {
        var owner = await _api.OwnerClientAsync();

        var profile = await owner.GetFromJsonAsync<UserResponse>("/api/auth/me");

        Assert.Equal("Platform", profile!.Role);
        Assert.False(profile.MustChangePassword);
    }

    [Fact]
    public async Task Creates_a_business_with_a_temporary_password_that_must_be_changed()
    {
        var username = NewUsername();
        var owner = await _api.OwnerClientAsync();

        var response = await owner.PostAsJsonAsync("/api/platform/businesses", new CreateBusinessRequest("Club Uno", "Ana", username));
        var created = await response.Content.ReadFromJsonAsync<CreateBusinessResponse>();
        var staff = await _api.SignedInAsync(username, created!.TemporaryPassword);
        var profile = await staff.GetFromJsonAsync<UserResponse>("/api/auth/me");

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(12, created.TemporaryPassword.Length);
        Assert.StartsWith("spk_", created.AgentToken);
        Assert.Equal(new UserResponse("Ana", username, "Admin", "Club Uno", true), profile);
    }

    [Fact]
    public async Task Clears_the_forced_change_after_the_owner_picks_a_password()
    {
        var username = NewUsername();
        await _api.CreateBusinessAsync(username, Password);

        var staff = await _api.SignedInAsync(username, Password);
        var profile = await staff.GetFromJsonAsync<UserResponse>("/api/auth/me");

        Assert.False(profile!.MustChangePassword);
    }

    [Fact]
    public async Task Generates_a_different_password_for_every_business()
    {
        var owner = await _api.OwnerClientAsync();

        var first = await Create(owner, NewUsername());
        var second = await Create(owner, NewUsername());

        Assert.NotEqual(first.TemporaryPassword, second.TemporaryPassword);
        Assert.NotEqual(first.AgentToken, second.AgentToken);
    }

    [Fact]
    public async Task Rejects_a_username_that_is_already_taken_in_any_case()
    {
        var username = NewUsername();
        var owner = await _api.OwnerClientAsync();
        await Create(owner, username);

        var response = await owner.PostAsJsonAsync("/api/platform/businesses", new CreateBusinessRequest("Otro", "Luis", username.ToUpperInvariant()));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Rejects_the_username_of_the_platform_owner()
    {
        var owner = await _api.OwnerClientAsync();

        var response = await owner.PostAsJsonAsync("/api/platform/businesses", new CreateBusinessRequest("Otro", "Luis", ApiFactory.OwnerUsername));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Theory]
    [InlineData("", "Ana", "valid.user")]
    [InlineData("Club", "", "valid.user")]
    [InlineData("Club", "Ana", "no spaces")]
    [InlineData("Club", "Ana", "ab")]
    public async Task Rejects_invalid_business_data(string business, string name, string username)
    {
        var owner = await _api.OwnerClientAsync();

        var response = await owner.PostAsJsonAsync("/api/platform/businesses", new CreateBusinessRequest(business, name, username));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Lists_businesses_with_their_trial_state_and_owner()
    {
        var username = NewUsername();
        var owner = await _api.OwnerClientAsync();
        var created = await Create(owner, username);

        var list = await owner.GetFromJsonAsync<List<PlatformBusinessResponse>>("/api/platform/businesses");
        var row = Assert.Single(list!, b => b.Id == created.BusinessId);

        Assert.Equal(username, row.OwnerUsername);
        Assert.Equal("Trial", row.Access);
        Assert.Equal("Active", row.Status);
        Assert.Equal(15, row.DaysLeft);
        Assert.Equal(SubscriptionTerms.DefaultMonthlyPrice, row.MonthlyPrice);
        Assert.False(row.HasPaid);
        Assert.Null(row.BlockReason);
    }

    [Fact]
    public async Task Shows_the_detail_with_the_trial_event()
    {
        var owner = await _api.OwnerClientAsync();
        var created = await Create(owner, NewUsername());

        var detail = await owner.GetFromJsonAsync<PlatformBusinessDetailResponse>($"/api/platform/businesses/{created.BusinessId}");

        Assert.Equal(SubscriptionEventTypes.TrialStarted, Assert.Single(detail!.Events).Type);
        Assert.StartsWith("platform:", detail.Events[0].Actor);
    }

    [Fact]
    public async Task Answers_not_found_for_an_unknown_business()
    {
        var owner = await _api.OwnerClientAsync();

        var response = await owner.GetAsync($"/api/platform/businesses/{Guid.NewGuid()}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Extends_the_trial_and_records_it()
    {
        var owner = await _api.OwnerClientAsync();
        var created = await Create(owner, NewUsername());

        var response = await owner.PostAsJsonAsync($"/api/platform/businesses/{created.BusinessId}/extend-trial", new ExtendTrialRequest(10));
        var detail = await response.Content.ReadFromJsonAsync<PlatformBusinessDetailResponse>();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(25, detail!.Business.DaysLeft);
        Assert.Contains(detail.Events, e => e.Type == SubscriptionEventTypes.TrialExtended && e.Detail == "10 días");
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-1)]
    [InlineData(366)]
    public async Task Rejects_an_invalid_number_of_trial_days(int days)
    {
        var owner = await _api.OwnerClientAsync();
        var created = await Create(owner, NewUsername());

        var response = await owner.PostAsJsonAsync($"/api/platform/businesses/{created.BusinessId}/extend-trial", new ExtendTrialRequest(days));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Suspends_and_reactivates_a_business()
    {
        var owner = await _api.OwnerClientAsync();
        var created = await Create(owner, NewUsername());

        var suspended = await Post(owner, created.BusinessId, "suspend");
        var reactivated = await Post(owner, created.BusinessId, "reactivate");

        Assert.Equal("Suspended", suspended!.Business.Status);
        Assert.Equal("Suspended", suspended.Business.BlockReason);
        Assert.Equal("Blocked", suspended.Business.Access);
        Assert.Equal("Active", reactivated!.Business.Status);
        Assert.Equal("Trial", reactivated.Business.Access);
        Assert.Equal(
            [SubscriptionEventTypes.Reactivated, SubscriptionEventTypes.Suspended, SubscriptionEventTypes.TrialStarted],
            reactivated.Events.Select(e => e.Type));
    }

    [Fact]
    public async Task Refuses_to_suspend_twice_or_reactivate_an_active_business()
    {
        var owner = await _api.OwnerClientAsync();
        var created = await Create(owner, NewUsername());

        var reactivate = await owner.PostAsync($"/api/platform/businesses/{created.BusinessId}/reactivate", null);
        await Post(owner, created.BusinessId, "suspend");
        var suspendAgain = await owner.PostAsync($"/api/platform/businesses/{created.BusinessId}/suspend", null);

        Assert.Equal(HttpStatusCode.Conflict, reactivate.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, suspendAgain.StatusCode);
    }

    [Fact]
    public async Task Changes_the_platform_owner_password()
    {
        var owner = await _api.OwnerClientAsync();

        var response = await owner.PostAsJsonAsync("/api/auth/password", new ChangePasswordRequest(ApiFactory.OwnerPassword, ApiFactory.OwnerPassword));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task Does_not_create_a_second_owner_when_one_exists()
    {
        await _api.OwnerClientAsync();

        await PlatformBootstrap.EnsureOwnerAsync(_api.Services);
        await PlatformBootstrap.EnsureOwnerAsync(_api.Services);

        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<Sportta.Api.Data.AppDbContext>();
        Assert.Single(db.PlatformAdmins);
    }

    private static string NewUsername() => $"user.{Guid.NewGuid():N}"[..20];

    private static async Task<CreateBusinessResponse> Create(HttpClient owner, string username) =>
        (await (await owner.PostAsJsonAsync("/api/platform/businesses", new CreateBusinessRequest("Club", "Owner", username)))
            .Content.ReadFromJsonAsync<CreateBusinessResponse>())!;

    private static async Task<PlatformBusinessDetailResponse?> Post(HttpClient owner, Guid id, string action) =>
        await (await owner.PostAsync($"/api/platform/businesses/{id}/{action}", null))
            .Content.ReadFromJsonAsync<PlatformBusinessDetailResponse>();
}
