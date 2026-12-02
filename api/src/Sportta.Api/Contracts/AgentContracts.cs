using System.ComponentModel.DataAnnotations;
using Sportta.Api.Models;

namespace Sportta.Api.Contracts;

public record GatewayRequest([Required, EmailAddress, StringLength(200)] string Email, [Required, StringLength(200)] string Password);

public record GatewayStatusResponse(bool IsConfigured, string? Email);

public record GatewayWebhookResponse(string WebhookUrl, string WebhookKey);

public record PhoneRequest([Required, StringLength(20)] string Phone);

public record CustomerRequest([Required, StringLength(120)] string FullName, [Required, StringLength(20)] string Phone);

public record CustomerResponse(Guid Id, string FullName);

public record AgentBookingRequest(
    Guid CourtId,
    DateOnly Date,
    [Range(0, 23)] int StartHour,
    [Range(1, 24)] int EndHour,
    [Required, StringLength(20)] string CustomerPhone,
    [StringLength(120)] string? CustomerName);

public record AgentCourtResponse(Guid CourtId, string CourtName, string Category, int AdvancePercentage, IReadOnlyList<FreeHour> Hours);

public record AgentPaymentResponse(int Amount, PaymentStatus Status, string? Qr, string? BrebKey, DateTimeOffset? ExpiresAt);

public record AgentBookingResponse(
    Guid Id,
    Guid CourtId,
    string CourtName,
    DateOnly Date,
    int StartHour,
    int EndHour,
    BookingStatus Status,
    int TotalPrice,
    AgentPaymentResponse? Payment);

public record PendingConfirmationResponse(Guid BookingId, string CustomerName, string CustomerPhone, string CourtName, int StartHour, int EndHour);

public record FactusWebhook(FactusWebhookData? Data);

public record FactusWebhookData([property: System.Text.Json.Serialization.JsonPropertyName("reference_code")] string? ReferenceCode);
