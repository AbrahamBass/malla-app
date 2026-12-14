using System.Security.Cryptography;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Subscriptions;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class PlatformService(
    IAccountRepository accounts,
    ISubscriptionRepository subscriptions,
    IPlatformRepository platform,
    SubscriptionBillingService billing,
    IPublicProfileRepository profiles,
    SubscriptionGate gate,
    SubscriptionSettings pricing,
    ITenantContext tenant,
    Passwords passwords,
    TimeProvider clock,
    ILogger<PlatformService> logger)
{
    private const string PasswordAlphabet = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private const int PasswordLength = 12;
    private const int EventsShown = 50;
    private const int InvoicesShown = 24;

    public async Task<CreateBusinessResponse> CreateBusinessAsync(CreateBusinessRequest request, Guid actor, CancellationToken token)
    {
        var username = request.Username.Trim().ToLowerInvariant();
        if (await accounts.UsernameExistsAsync(username, token))
            throw DomainException.Conflict("USERNAME_TAKEN", "El usuario ya existe.");

        var now = clock.GetUtcNow();
        var temporary = RandomNumberGenerator.GetString(PasswordAlphabet, PasswordLength);
        var secret = AgentSecrets.Create();
        var business = new Business { Name = request.BusinessName.Trim(), AgentTokenHash = secret.Hash, AgentTokenPrefix = secret.Prefix };
        var owner = new Employee
        {
            FullName = request.FullName.Trim(),
            Username = username,
            PasswordHash = passwords.Hash(temporary),
            Role = EmployeeRole.Admin,
            MustChangePassword = true
        };
        var subscription = Subscription.StartTrial(business.Id, now, pricing.MonthlyPrice);
        tenant.Use(business.Id);
        accounts.Add(business, owner);
        subscriptions.Add(subscription);
        Record(business.Id, SubscriptionEventTypes.TrialStarted, null, actor);
        await subscriptions.SaveAsync(token);
        logger.LogInformation("Business {BusinessId} created by platform admin {AdminId}", business.Id, actor);
        return new CreateBusinessResponse(business.Id, username, temporary, secret.Token, subscription.TrialEndsAt);
    }

    public async Task<List<PlatformBusinessResponse>> ListAsync(CancellationToken token)
    {
        var now = clock.GetUtcNow();
        return (await platform.ListAsync(token)).Select(row => Describe(row, now)).ToList();
    }

    public async Task<PlatformBusinessDetailResponse> GetAsync(Guid businessId, CancellationToken token)
    {
        var row = await platform.FindAsync(businessId, token) ?? throw BusinessNotFound();
        var events = await platform.EventsAsync(businessId, EventsShown, token);
        var invoices = await subscriptions.InvoicesAsync(businessId, InvoicesShown, token);
        return new PlatformBusinessDetailResponse(
            Describe(row, clock.GetUtcNow()),
            events.Select(e => new SubscriptionEventResponse(e.Type, e.Detail, e.Actor, e.OccurredAt)).ToList(),
            SubscriptionBillingService.Describe(invoices));
    }

    public async Task<PlatformBusinessDetailResponse> RegisterPaymentAsync(
        Guid businessId, ManualPaymentRequest request, Guid actor, CancellationToken token)
    {
        await billing.RegisterManualPaymentAsync(businessId, request, actor, token);
        gate.Forget(businessId);
        return await GetAsync(businessId, token);
    }

    public Task<PlatformBusinessDetailResponse> ExtendTrialAsync(Guid businessId, int days, Guid actor, CancellationToken token) =>
        ChangeAsync(businessId, actor, SubscriptionEventTypes.TrialExtended, $"{days} días",
            subscription => subscription.ExtendTrial(days, clock.GetUtcNow()), token);

    public Task<PlatformBusinessDetailResponse> SuspendAsync(Guid businessId, Guid actor, CancellationToken token) =>
        ChangeAsync(businessId, actor, SubscriptionEventTypes.Suspended, null, subscription =>
        {
            if (subscription.Status != SubscriptionStatus.Active)
                throw DomainException.Conflict("NOT_ACTIVE", "La suscripción no está activa.");
            subscription.Suspend();
        }, token);

    public Task<PlatformBusinessDetailResponse> ReactivateAsync(Guid businessId, Guid actor, CancellationToken token) =>
        ChangeAsync(businessId, actor, SubscriptionEventTypes.Reactivated, null, subscription =>
        {
            if (subscription.Status != SubscriptionStatus.Suspended)
                throw DomainException.Conflict("NOT_SUSPENDED", "La suscripción no está suspendida.");
            subscription.Reactivate();
        }, token);

    public async Task<PlatformBusinessDetailResponse> SetListingHiddenAsync(Guid businessId, bool hidden, Guid actor, CancellationToken token)
    {
        tenant.Use(businessId);
        var profile = await profiles.FindOfBusinessAsync(businessId, token)
            ?? throw DomainException.Conflict("NO_PROFILE", "El centro todavía no tiene perfil público.");
        profile.HiddenByPlatform = hidden;
        profile.UpdatedAt = clock.GetUtcNow();
        Record(businessId, hidden ? SubscriptionEventTypes.ListingHidden : SubscriptionEventTypes.ListingShown, null, actor);
        await profiles.SaveAsync(token);
        return await GetAsync(businessId, token);
    }

    private async Task<PlatformBusinessDetailResponse> ChangeAsync(
        Guid businessId, Guid actor, string eventType, string? detail, Action<Subscription> change, CancellationToken token)
    {
        var subscription = await subscriptions.FindForUpdateAsync(businessId, token) ?? throw BusinessNotFound();
        change(subscription);
        Record(businessId, eventType, detail, actor);
        await subscriptions.SaveAsync(token);
        gate.Forget(businessId);
        logger.LogInformation("Subscription of business {BusinessId} changed: {EventType}", businessId, eventType);
        return await GetAsync(businessId, token);
    }

    private void Record(Guid businessId, string type, string? detail, Guid actor) =>
        subscriptions.Record(new SubscriptionEvent
        {
            BusinessId = businessId,
            Type = type,
            Detail = detail,
            Actor = $"platform:{actor}",
            OccurredAt = clock.GetUtcNow()
        });

    private PlatformBusinessResponse Describe(BusinessRow row, DateTimeOffset now)
    {
        var access = row.Subscription?.AccessAt(now) ?? SubscriptionAccess.Missing;
        return new PlatformBusinessResponse(
            row.Business.Id,
            row.Business.Name,
            row.OwnerUsername,
            row.Business.CreatedAt,
            (row.Subscription?.Status ?? SubscriptionStatus.Active).ToString(),
            access.State.ToString(),
            access.Reason == BlockReason.None ? null : access.Reason.ToString(),
            access.ValidUntil,
            access.BlockedAt,
            access.DaysLeft,
            row.Subscription?.MonthlyPrice ?? pricing.MonthlyPrice,
            row.Subscription?.HasPaid ?? false,
            (row.Profile?.Listing ?? ListingState.NotPublished).ToString());
    }

    private static DomainException BusinessNotFound() =>
        DomainException.NotFound("BUSINESS_NOT_FOUND", "El negocio no existe.");
}
