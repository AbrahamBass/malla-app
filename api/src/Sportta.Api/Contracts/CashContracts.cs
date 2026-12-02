using System.ComponentModel.DataAnnotations;
using Sportta.Api.Models;

namespace Sportta.Api.Contracts;

public record CashMovementRequest(
    DateOnly Date,
    [Required, StringLength(80)] string Concept,
    MovementType Type,
    MovementCategory Category,
    PaymentMethod Method,
    [Range(1, int.MaxValue)] int Amount);

public record VoidMovementRequest([Required, StringLength(200)] string Reason);

public record CashMovementResponse(
    Guid Id,
    DateOnly Date,
    string Concept,
    MovementType Type,
    MovementCategory Category,
    PaymentMethod Method,
    int Amount,
    MovementSource Source,
    string? VoidReason);
