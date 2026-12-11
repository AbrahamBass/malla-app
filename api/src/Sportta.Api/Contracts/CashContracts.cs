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

public record CashQuery(
    DateOnly? From,
    DateOnly? To,
    MovementType? Type,
    PaymentMethod? Method,
    MovementCategory? Category,
    [StringLength(80)] string? Search,
    [Range(1, 100_000)] int Page = 1,
    [Range(1, 100)] int PageSize = 8);

public record CashTotalResponse(MovementType Type, PaymentMethod Method, long Total);

public record CashPageResponse(
    IReadOnlyList<CashMovementResponse> Items,
    int Total,
    IReadOnlyList<CashTotalResponse> Totals);
