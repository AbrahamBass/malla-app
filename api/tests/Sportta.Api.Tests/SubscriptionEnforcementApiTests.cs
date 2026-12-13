using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Infrastructure.Idempotency;

namespace Sportta.Api.Tests;

public class SubscriptionEnforcementApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private readonly ApiFactory _api;

    public SubscriptionEnforcementApiTests(ApiFactory api)
    {
        _api = api;
        _api.Clock.Reset();
    }

    [Fact]
    public async Task Lets_a_business_work_during_the_trial()
    {
        var (_, staff, _) = await NewBusiness();

        Assert.Equal(HttpStatusCode.OK, (await staff.GetAsync("/api/courts")).StatusCode);
    }

    [Fact]
    public async Task Keeps_working_during_the_grace_period()
    {
        var (_, staff, _) = await NewBusiness();

        _api.Clock.Advance(TimeSpan.FromDays(17));

        Assert.Equal(HttpStatusCode.OK, (await staff.GetAsync("/api/courts")).StatusCode);
        Assert.Equal("Grace", (await staff.GetFromJsonAsync<SubscriptionStatusResponse>("/api/subscription"))!.Access);
    }

    [Fact]
    public async Task Blocks_staff_endpoints_once_the_grace_has_ended()
    {
        var (_, staff, _) = await NewBusiness();

        _api.Clock.Advance(TimeSpan.FromDays(21));
        var response = await staff.GetAsync("/api/courts");

        Assert.Equal(HttpStatusCode.PaymentRequired, response.StatusCode);
        Assert.Equal("SUBSCRIPTION_BLOCKED", await CodeOf(response));
    }

    [Fact]
    public async Task Blocks_a_receptionist_too()
    {
        var (created, _, _) = await NewBusiness();
        var receptionist = _api.ClientFor(created.BusinessId, "Receptionist");

        _api.Clock.Advance(TimeSpan.FromDays(21));

        Assert.Equal(HttpStatusCode.PaymentRequired, (await receptionist.GetAsync("/api/courts")).StatusCode);
    }

    [Fact]
    public async Task Stops_the_agent_from_booking_when_blocked()
    {
        var (_, _, agent) = await NewBusiness();
        Assert.Equal(HttpStatusCode.OK, (await agent.GetAsync("/api/agent/me")).StatusCode);

        _api.Clock.Advance(TimeSpan.FromDays(21));
        var response = await agent.GetAsync("/api/agent/me");

        Assert.Equal(HttpStatusCode.PaymentRequired, response.StatusCode);
        Assert.Equal("SUBSCRIPTION_BLOCKED", await CodeOf(response));
    }

    [Fact]
    public async Task Leaves_sign_in_profile_and_payment_open_when_blocked()
    {
        var (created, staff, _) = await NewBusiness();
        _api.Clock.Advance(TimeSpan.FromDays(21));

        Assert.Equal(HttpStatusCode.OK, (await staff.GetAsync("/api/auth/me")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await staff.GetAsync("/api/subscription")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await staff.PostAsync("/api/subscription/charge", null)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await staff.GetAsync("/api/subscription/invoices")).StatusCode);
        Assert.Equal(created.Username, (await staff.GetFromJsonAsync<UserResponse>("/api/auth/me"))!.Username);
    }

    [Fact]
    public async Task Reports_the_blocked_state()
    {
        var (_, staff, _) = await NewBusiness();

        _api.Clock.Advance(TimeSpan.FromDays(21));
        var status = await staff.GetFromJsonAsync<SubscriptionStatusResponse>("/api/subscription");

        Assert.Equal("Blocked", status!.Access);
        Assert.Equal("Unpaid", status.BlockReason);
    }

    [Fact]
    public async Task Restores_everything_as_soon_as_the_payment_is_confirmed()
    {
        var (created, staff, agent) = await NewBusiness();
        _api.Clock.Advance(TimeSpan.FromDays(21));
        Assert.Equal(HttpStatusCode.PaymentRequired, (await staff.GetAsync("/api/courts")).StatusCode);

        await staff.PostAsync("/api/subscription/charge", null);
        _api.Factus.MarkPaid(await ReferenceOf(created.BusinessId));
        await staff.PostAsync("/api/subscription/verify", null);

        Assert.Equal(HttpStatusCode.OK, (await staff.GetAsync("/api/courts")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await agent.GetAsync("/api/agent/me")).StatusCode);
    }

    [Fact]
    public async Task Restores_access_when_the_platform_owner_registers_a_manual_payment()
    {
        var (created, staff, _) = await NewBusiness();
        using var owner = await _api.OwnerClientAsync();
        _api.Clock.Advance(TimeSpan.FromDays(21));
        Assert.Equal(HttpStatusCode.PaymentRequired, (await staff.GetAsync("/api/courts")).StatusCode);

        var message = new HttpRequestMessage(HttpMethod.Post, $"/api/platform/businesses/{created.BusinessId}/payments")
        {
            Content = JsonContent.Create(new ManualPaymentRequest("Efectivo", null))
        };
        message.Headers.Add(IdempotencyFilter.Header, Guid.NewGuid().ToString());
        Assert.Equal(HttpStatusCode.OK, (await owner.SendAsync(message)).StatusCode);

        Assert.Equal(HttpStatusCode.OK, (await staff.GetAsync("/api/courts")).StatusCode);
    }

    [Fact]
    public async Task Blocks_at_once_when_the_platform_owner_suspends_and_restores_on_reactivation()
    {
        var (created, staff, _) = await NewBusiness();
        Assert.Equal(HttpStatusCode.OK, (await staff.GetAsync("/api/courts")).StatusCode);
        using var owner = await _api.OwnerClientAsync();

        await owner.PostAsync($"/api/platform/businesses/{created.BusinessId}/suspend", null);
        var suspended = await staff.GetAsync("/api/courts");
        await owner.PostAsync($"/api/platform/businesses/{created.BusinessId}/reactivate", null);
        var reactivated = await staff.GetAsync("/api/courts");

        Assert.Equal(HttpStatusCode.PaymentRequired, suspended.StatusCode);
        Assert.Equal(HttpStatusCode.OK, reactivated.StatusCode);
    }

    [Fact]
    public async Task Blocks_a_business_that_has_no_subscription_record()
    {
        var (created, staff, _) = await NewBusiness();
        using (var scope = _api.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.Subscriptions.RemoveRange(db.Subscriptions.Where(s => s.BusinessId == created.BusinessId));
            await db.SaveChangesAsync();
        }

        Assert.Equal(HttpStatusCode.PaymentRequired, (await staff.GetAsync("/api/courts")).StatusCode);
    }

    [Fact]
    public async Task Leaves_other_businesses_untouched()
    {
        var (blocked, blockedStaff, _) = await NewBusiness();
        var (_, other, _) = await NewBusiness();
        using var owner = await _api.OwnerClientAsync();

        await owner.PostAsync($"/api/platform/businesses/{blocked.BusinessId}/suspend", null);

        Assert.Equal(HttpStatusCode.PaymentRequired, (await blockedStaff.GetAsync("/api/courts")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await other.GetAsync("/api/courts")).StatusCode);
    }

    [Fact]
    public async Task Keeps_the_platform_owner_out_of_business_endpoints()
    {
        using var owner = await _api.OwnerClientAsync();

        var response = await owner.GetAsync("/api/courts");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal("PLATFORM_ONLY", await CodeOf(response));
        Assert.Equal(HttpStatusCode.OK, (await owner.GetAsync("/api/platform/businesses")).StatusCode);
    }

    [Fact]
    public async Task Requires_the_temporary_password_to_be_changed_before_anything_else()
    {
        var username = NewUsername();
        using var owner = await _api.OwnerClientAsync();
        var created = await (await owner.PostAsJsonAsync("/api/platform/businesses", new CreateBusinessRequest("Club", "Ana", username)))
            .Content.ReadFromJsonAsync<CreateBusinessResponse>();
        var staff = await _api.SignedInAsync(username, created!.TemporaryPassword);

        var blocked = await staff.GetAsync("/api/courts");
        var profile = await staff.GetAsync("/api/auth/me");
        var change = await staff.PostAsJsonAsync("/api/auth/password", new ChangePasswordRequest(created.TemporaryPassword, Password));
        var allowed = await staff.GetAsync("/api/courts");

        Assert.Equal(HttpStatusCode.Forbidden, blocked.StatusCode);
        Assert.Equal("PASSWORD_CHANGE_REQUIRED", await CodeOf(blocked));
        Assert.Equal(HttpStatusCode.OK, profile.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, change.StatusCode);
        Assert.Equal(HttpStatusCode.OK, allowed.StatusCode);
    }

    [Fact]
    public async Task Does_not_stop_a_business_from_receiving_payment_confirmations_while_blocked()
    {
        var (created, _, _) = await NewBusiness();
        _api.Clock.Advance(TimeSpan.FromDays(21));

        var response = await _api.CreateClient().PostAsJsonAsync(
            $"/api/webhooks/factus/{created.BusinessId}?key=anything", new { data = new { reference_code = "BK-none" } });

        Assert.NotEqual(HttpStatusCode.PaymentRequired, response.StatusCode);
    }

    private static string NewUsername() => $"user.{Guid.NewGuid():N}"[..20];

    private async Task<(CreateBusinessResponse Created, HttpClient Staff, HttpClient Agent)> NewBusiness()
    {
        var username = NewUsername();
        var created = await _api.CreateBusinessAsync(username, Password);
        var agent = _api.CreateClient();
        agent.DefaultRequestHeaders.Add(AgentAuthentication.Header, created.AgentToken);
        return (created, await _api.SignedInAsync(username, Password), agent);
    }

    private async Task<string> ReferenceOf(Guid businessId)
    {
        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return (await db.SubscriptionCharges.Where(c => c.BusinessId == businessId).SingleAsync()).Reference;
    }

    private static async Task<string?> CodeOf(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString();
}
