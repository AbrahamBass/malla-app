using System.ComponentModel.DataAnnotations;

namespace Sportta.Api.Contracts;

public record SubscriptionStatusResponse(
    string Access,
    string Status,
    string? BlockReason,
    DateTimeOffset? ValidUntil,
    DateTimeOffset? BlockedAt,
    int DaysLeft,
    int MonthlyPrice,
    bool HasPaid,
    bool CanPay,
    DateTimeOffset? NextPeriodStart,
    DateTimeOffset? NextPeriodEnd);

public record SubscriptionChargeResponse(
    Guid InvoiceId,
    int Amount,
    string? Qr,
    string? BrebKey,
    DateTimeOffset ExpiresAt,
    DateTimeOffset PeriodStart,
    DateTimeOffset PeriodEnd);

public record InvoiceResponse(
    Guid Id,
    int Sequence,
    int Amount,
    string Status,
    DateTimeOffset? PeriodStart,
    DateTimeOffset? PeriodEnd,
    DateTimeOffset? PaidAt,
    string? Method,
    DateTimeOffset CreatedAt);

public record ManualPaymentRequest(
    [StringLength(200)] string? Note,
    [Range(1, 100_000_000)] int? Amount);
