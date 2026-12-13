namespace Sportta.Api.Models;

public enum InvoiceStatus { Pending, Paid, Void }

public enum ChargeStatus { Pending, Paid, Expired, Failed, NeedsReview }

public static class InvoiceMethods
{
    public const string Factus = "factus";
    public const string Manual = "manual";
}

public class SubscriptionInvoice
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid BusinessId { get; set; }
    public int Sequence { get; set; }
    public int Amount { get; set; }
    public InvoiceStatus Status { get; set; } = InvoiceStatus.Pending;
    public DateTimeOffset? PeriodStart { get; set; }
    public DateTimeOffset? PeriodEnd { get; set; }
    public DateTimeOffset? PaidAt { get; set; }
    public string? Method { get; set; }
    public string? RegisteredBy { get; set; }
    public string? Note { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public void MarkPaid(BillingPeriod period, string method, DateTimeOffset now)
    {
        Status = InvoiceStatus.Paid;
        PeriodStart = period.Start;
        PeriodEnd = period.End;
        PaidAt = now;
        Method = method;
    }
}

public class SubscriptionCharge
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid BusinessId { get; set; }
    public Guid InvoiceId { get; set; }
    public required string Reference { get; set; }
    public string? Qr { get; set; }
    public string? BrebKey { get; set; }
    public ChargeStatus Status { get; set; } = ChargeStatus.Pending;
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? PaidAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
