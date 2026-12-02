using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class CashService(
    ICashRepository cash,
    IAvailabilityRepository availability,
    BusinessCalendar calendar,
    TimeProvider clock,
    ILogger<CashService> logger)
{
    private static readonly Dictionary<MovementType, MovementCategory[]> ManualCategories = new()
    {
        [MovementType.Income] = [MovementCategory.Sales, MovementCategory.OtherIncome],
        [MovementType.Expense] =
        [
            MovementCategory.Payroll, MovementCategory.Supplies, MovementCategory.Utilities,
            MovementCategory.Rent, MovementCategory.Maintenance, MovementCategory.OtherExpense
        ]
    };

    public Task<List<CashMovementResponse>> ListAsync(DateOnly? from, DateOnly? to, CancellationToken token) =>
        cash.ListAsync(from, to, token);

    public async Task<CashMovementResponse> RegisterAsync(CashMovementRequest request, CancellationToken token)
    {
        await EnsureValidAsync(request, token);
        var movement = new CashMovement
        {
            Date = request.Date,
            Concept = request.Concept.Trim(),
            Type = request.Type,
            Category = request.Category,
            Method = request.Method,
            Amount = request.Amount,
            Source = MovementSource.Manual
        };
        cash.Add(movement);
        await cash.SaveAsync(token);
        logger.LogInformation("Cash movement {MovementId} registered", movement.Id);
        return Describe(movement);
    }

    public async Task VoidAsync(Guid id, string reason, CancellationToken token)
    {
        var movement = await cash.FindAsync(id, token)
            ?? throw DomainException.NotFound("MOVEMENT_NOT_FOUND", "El movimiento no existe.");
        if (movement.Source == MovementSource.Booking)
            throw DomainException.Conflict("BOOKING_MOVEMENT", "Los pagos de reservas no se anulan desde la caja.");
        if (movement.VoidedAt is not null)
            throw DomainException.Conflict("ALREADY_VOIDED", "El movimiento ya está anulado.");
        movement.VoidReason = string.IsNullOrWhiteSpace(reason)
            ? throw new DomainException("REASON_REQUIRED", "El motivo es obligatorio.")
            : reason.Trim();
        movement.VoidedAt = clock.GetUtcNow();
        await cash.SaveAsync(token);
        logger.LogInformation("Cash movement {MovementId} voided", movement.Id);
    }

    private async Task EnsureValidAsync(CashMovementRequest request, CancellationToken token)
    {
        if (string.IsNullOrWhiteSpace(request.Concept))
            throw new DomainException("CONCEPT_REQUIRED", "El concepto es obligatorio.");
        if (!ManualCategories.GetValueOrDefault(request.Type, []).Contains(request.Category))
            throw new DomainException("INVALID_CATEGORY", "La categoría no corresponde al tipo.");
        if (request.Date > calendar.Today(await availability.BusinessAsync(token)))
            throw new DomainException("FUTURE_DATE", "La fecha no puede ser futura.");
    }

    private static CashMovementResponse Describe(CashMovement m) =>
        new(m.Id, m.Date, m.Concept, m.Type, m.Category, m.Method, m.Amount, m.Source, m.VoidReason);
}
