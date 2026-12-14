using Sportta.Api.Infrastructure.Errors;

namespace Sportta.Api.Models;

public static class SubscriptionTerms
{
    public const int TrialDays = 15;
    public const int GraceDays = 5;
    public const int RenewalWindowDays = 7;
    public const int DefaultMonthlyPrice = 129_900;
    public static readonly TimeSpan BillingOffset = TimeSpan.FromHours(-5);
}

public enum SubscriptionStatus { Active, Suspended, Canceled }

public enum AccessState { Trial, Paid, Grace, Blocked }

public enum BlockReason { None, Unpaid, Suspended, Canceled }

public readonly record struct BillingPeriod(DateTimeOffset Start, DateTimeOffset End);

public record SubscriptionAccess(
    AccessState State, BlockReason Reason, DateTimeOffset? ValidUntil, DateTimeOffset? BlockedAt, int DaysLeft)
{
    public bool AllowsUse => State != AccessState.Blocked;

    public static SubscriptionAccess Missing { get; } = new(AccessState.Blocked, BlockReason.Unpaid, null, null, 0);
}

public class Subscription
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid BusinessId { get; set; }
    public SubscriptionStatus Status { get; set; } = SubscriptionStatus.Active;
    public DateTimeOffset TrialEndsAt { get; set; }
    public DateTimeOffset? BillingAnchor { get; set; }
    public int RunPeriods { get; set; }
    public DateTimeOffset? CurrentPeriodEnd { get; set; }
    public int MonthlyPrice { get; set; }
    public int Version { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public bool HasPaid => BillingAnchor is not null;

    public DateTimeOffset ValidUntil => CurrentPeriodEnd ?? TrialEndsAt;

    public DateTimeOffset BlockedAt => ValidUntil.AddDays(SubscriptionTerms.GraceDays);

    public static Subscription StartTrial(Guid businessId, DateTimeOffset now, int monthlyPrice) => new()
    {
        BusinessId = businessId,
        TrialEndsAt = now.AddDays(SubscriptionTerms.TrialDays),
        MonthlyPrice = monthlyPrice,
        CreatedAt = now
    };

    public SubscriptionAccess AccessAt(DateTimeOffset now)
    {
        if (Status != SubscriptionStatus.Active)
            return Stopped();
        if (now < ValidUntil)
            return Allowed(HasPaid ? AccessState.Paid : AccessState.Trial, ValidUntil, now);
        if (now < BlockedAt)
            return Allowed(AccessState.Grace, BlockedAt, now);
        return new SubscriptionAccess(AccessState.Blocked, BlockReason.Unpaid, ValidUntil, BlockedAt, 0);
    }

    public bool CanRenew(DateTimeOffset now) =>
        Status != SubscriptionStatus.Canceled
        && (!HasPaid || ValidUntil <= now.AddDays(SubscriptionTerms.RenewalWindowDays));

    public BillingPeriod NextPeriod(DateTimeOffset now)
    {
        var (anchor, run) = Plan(now);
        return new BillingPeriod(Months(anchor, run), Months(anchor, run + 1));
    }

    public BillingPeriod ApplyPayment(DateTimeOffset now)
    {
        if (!CanRenew(now))
            throw DomainException.Conflict("SUBSCRIPTION_NOT_RENEWABLE", "La suscripción ya tiene un mes pagado por adelantado.");
        var (anchor, run) = Plan(now);
        var period = new BillingPeriod(Months(anchor, run), Months(anchor, run + 1));
        BillingAnchor = anchor;
        RunPeriods = run + 1;
        CurrentPeriodEnd = period.End;
        Version++;
        return period;
    }

    public void ExtendTrial(int days, DateTimeOffset now)
    {
        if (HasPaid)
            throw DomainException.Conflict("TRIAL_OVER", "El negocio ya pagó, no tiene prueba que extender.");
        if (days <= 0)
            throw new DomainException("INVALID_DAYS", "Los días deben ser mayores que cero.");
        TrialEndsAt = (TrialEndsAt > now ? TrialEndsAt : now).AddDays(days);
        Version++;
    }

    public void Suspend()
    {
        Status = SubscriptionStatus.Suspended;
        Version++;
    }

    public void Reactivate()
    {
        Status = SubscriptionStatus.Active;
        Version++;
    }

    public void Cancel()
    {
        Status = SubscriptionStatus.Canceled;
        Version++;
    }

    private SubscriptionAccess Stopped()
    {
        var reason = Status == SubscriptionStatus.Suspended ? BlockReason.Suspended : BlockReason.Canceled;
        return new SubscriptionAccess(AccessState.Blocked, reason, ValidUntil, BlockedAt, 0);
    }

    private SubscriptionAccess Allowed(AccessState state, DateTimeOffset limit, DateTimeOffset now) =>
        new(state, BlockReason.None, ValidUntil, BlockedAt, (int)Math.Ceiling((limit - now).TotalDays));

    private (DateTimeOffset Anchor, int Run) Plan(DateTimeOffset now) =>
        BillingAnchor is { } anchor && now < BlockedAt ? (anchor, RunPeriods)
        : now >= BlockedAt ? (now, 0)
        : (TrialEndsAt, 0);

    private static DateTimeOffset Months(DateTimeOffset anchor, int count) =>
        anchor.ToOffset(SubscriptionTerms.BillingOffset).AddMonths(count);
}

public static class SubscriptionEventTypes
{
    public const string TrialStarted = "trial_started";
    public const string TrialExtended = "trial_extended";
    public const string Suspended = "suspended";
    public const string Reactivated = "reactivated";
    public const string Canceled = "canceled";
    public const string PaymentApplied = "payment_applied";
    public const string ManualPayment = "manual_payment";
    public const string DuplicatePayment = "duplicate_payment";
    public const string ShortPayment = "short_payment";
    public const string InvoiceCreated = "invoice_created";
    public const string ListingHidden = "listing_hidden";
    public const string ListingShown = "listing_shown";
}

public class SubscriptionEvent
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid BusinessId { get; set; }
    public required string Type { get; set; }
    public string? Detail { get; set; }
    public required string Actor { get; set; }
    public DateTimeOffset OccurredAt { get; set; } = DateTimeOffset.UtcNow;
}
