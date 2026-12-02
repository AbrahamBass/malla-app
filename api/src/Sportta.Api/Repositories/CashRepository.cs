using Microsoft.EntityFrameworkCore;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface ICashRepository
{
    Task<List<CashMovementResponse>> ListAsync(DateOnly? from, DateOnly? to, CancellationToken token);
    Task<CashMovement?> FindAsync(Guid id, CancellationToken token);
    void Add(CashMovement movement);
    Task SaveAsync(CancellationToken token);
}

public class CashRepository(AppDbContext db) : ICashRepository
{
    public Task<List<CashMovementResponse>> ListAsync(DateOnly? from, DateOnly? to, CancellationToken token) =>
        db.CashMovements.AsNoTracking()
            .Where(m => (from == null || m.Date >= from) && (to == null || m.Date <= to))
            .OrderByDescending(m => m.Date).ThenByDescending(m => m.CreatedAt)
            .Select(m => new CashMovementResponse(
                m.Id, m.Date, m.Concept, m.Type, m.Category, m.Method, m.Amount, m.Source, m.VoidReason))
            .ToListAsync(token);

    public Task<CashMovement?> FindAsync(Guid id, CancellationToken token) =>
        db.CashMovements.FirstOrDefaultAsync(m => m.Id == id, token);

    public void Add(CashMovement movement) => db.CashMovements.Add(movement);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}
