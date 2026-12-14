using System.ComponentModel.DataAnnotations;
using Sportta.Api.Models;

namespace Sportta.Api.Contracts;

public record CreateBusinessRequest(
    [Required, StringLength(120)] string BusinessName,
    [Required, StringLength(120)] string FullName,
    [Required, RegularExpression("^[A-Za-z0-9._-]{3,60}$")] string Username);

public record CreateBusinessResponse(
    Guid BusinessId, string Username, string TemporaryPassword, string AgentToken, DateTimeOffset TrialEndsAt);

public record ExtendTrialRequest([Range(1, 365)] int Days);

public record PlatformBusinessResponse(
    Guid Id,
    string Name,
    string? OwnerUsername,
    DateTimeOffset CreatedAt,
    string Status,
    string Access,
    string? BlockReason,
    DateTimeOffset? ValidUntil,
    DateTimeOffset? BlockedAt,
    int DaysLeft,
    int MonthlyPrice,
    bool HasPaid,
    string Listing);

public record SubscriptionEventResponse(string Type, string? Detail, string Actor, DateTimeOffset OccurredAt);

public record PlatformBusinessDetailResponse(
    PlatformBusinessResponse Business,
    IReadOnlyList<SubscriptionEventResponse> Events,
    IReadOnlyList<InvoiceResponse> Invoices);
