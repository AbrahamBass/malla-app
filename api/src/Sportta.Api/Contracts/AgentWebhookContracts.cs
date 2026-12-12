using System.ComponentModel.DataAnnotations;
using Sportta.Api.Models;

namespace Sportta.Api.Contracts;

public record AgentWebhookRequest([Required, StringLength(500)] string Url);

public record AgentWebhookStatusResponse(string? Url, bool IsConfigured);

public record AgentWebhookResponse(string Url, string Secret);

public record AgentWebhookBooking(
    Guid Id,
    string CourtName,
    DateOnly Date,
    int StartHour,
    int EndHour,
    BookingStatus Status,
    int Total,
    int Paid,
    int Pending);

public record AgentWebhookPayment(Guid Id, PaymentMethod Method, int Amount, PaymentStatus Status);

public record AgentWebhookCustomer(string Name, string Phone);

public record AgentWebhookPayload(
    string Event,
    Guid BusinessId,
    AgentWebhookBooking Booking,
    AgentWebhookPayment Payment,
    AgentWebhookCustomer Customer);
