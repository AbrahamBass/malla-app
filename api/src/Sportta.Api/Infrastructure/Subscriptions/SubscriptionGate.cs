using Microsoft.Extensions.Caching.Memory;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Infrastructure.Subscriptions;

public class SubscriptionGate(IMemoryCache cache, TimeProvider clock)
{
    private static readonly TimeSpan KnownFor = TimeSpan.FromSeconds(60);
    private static readonly TimeSpan MissingFor = TimeSpan.FromSeconds(10);

    private sealed record Snapshot(Subscription? Subscription);

    public async Task<SubscriptionAccess> AccessAsync(Guid businessId, ISubscriptionRepository subscriptions, CancellationToken token)
    {
        var snapshot = await cache.GetOrCreateAsync(Key(businessId), async entry =>
        {
            var subscription = await subscriptions.FindAsync(businessId, token);
            entry.AbsoluteExpirationRelativeToNow = subscription is null ? MissingFor : KnownFor;
            return new Snapshot(subscription);
        });
        return snapshot?.Subscription?.AccessAt(clock.GetUtcNow()) ?? SubscriptionAccess.Missing;
    }

    public void Forget(Guid businessId) => cache.Remove(Key(businessId));

    private static string Key(Guid businessId) => $"subscription:{businessId}";
}

public class SubscriptionGateMiddleware(RequestDelegate next)
{
    private static readonly PathString[] AlwaysOpen = ["/api/auth", "/api/subscription", "/health"];
    private static readonly PathString PlatformArea = "/api/platform";
    private static readonly PathString AuthArea = "/api/auth";

    public const string MustChangePasswordItem = "must-change-password";

    public async Task InvokeAsync(HttpContext context, SubscriptionGate gate, ISubscriptionRepository subscriptions)
    {
        if (context.User.Identity?.IsAuthenticated == true)
            await EnsureAllowedAsync(context, gate, subscriptions);
        await next(context);
    }

    private static async Task EnsureAllowedAsync(HttpContext context, SubscriptionGate gate, ISubscriptionRepository subscriptions)
    {
        var path = context.Request.Path;
        if (context.User.IsInRole(AppClaims.PlatformRole))
        {
            if (!path.StartsWithSegments(PlatformArea) && !path.StartsWithSegments(AuthArea))
                throw new DomainException("PLATFORM_ONLY", "Esta cuenta solo administra la plataforma.", StatusCodes.Status403Forbidden);
            return;
        }

        if (context.Items.ContainsKey(MustChangePasswordItem) && !path.StartsWithSegments(AuthArea))
            throw new DomainException("PASSWORD_CHANGE_REQUIRED", "Debes cambiar tu contraseña para continuar.", StatusCodes.Status403Forbidden);
        if (AlwaysOpen.Any(open => path.StartsWithSegments(open)))
            return;
        if (!Guid.TryParse(context.User.FindFirst(AppClaims.BusinessId)?.Value, out var businessId))
            return;
        var access = await gate.AccessAsync(businessId, subscriptions, context.RequestAborted);
        if (!access.AllowsUse)
            throw new DomainException(
                "SUBSCRIPTION_BLOCKED", "La suscripción no está activa. Paga tu mensualidad o contáctanos.", StatusCodes.Status402PaymentRequired);
    }
}
