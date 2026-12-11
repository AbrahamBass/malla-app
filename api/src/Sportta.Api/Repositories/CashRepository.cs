using Microsoft.EntityFrameworkCore;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface ICashRepository
{
    Task<CashPageResponse> PageAsync(CashQuery query, CancellationToken token);
    Task<CashMovement?> FindAsync(Guid id, CancellationToken token);
    void Add(CashMovement movement);
    Task SaveAsync(CancellationToken token);
}

public class CashRepository(AppDbContext db) : ICashRepository
{
    public async Task<CashPageResponse> PageAsync(CashQuery query, CancellationToken token)
    {
        var matching = Matching(query);
        var total = await matching.CountAsync(token);
        var totals = await matching
            .Where(m => m.VoidedAt == null)
            .GroupBy(m => new { m.Type, m.Method })
            .Select(g => new { g.Key.Type, g.Key.Method, Total = g.Sum(m => (long)m.Amount) })
            .ToListAsync(token);
        var items = await matching
            .OrderByDescending(m => m.Date).ThenByDescending(m => m.CreatedAt).ThenByDescending(m => m.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(m => new CashMovementResponse(
                m.Id, m.Date, m.Concept, m.Type, m.Category, m.Method, m.Amount, m.Source, m.VoidReason))
            .ToListAsync(token);
        return new CashPageResponse(items, total, [.. totals.Select(t => new CashTotalResponse(t.Type, t.Method, t.Total))]);
    }

    public Task<CashMovement?> FindAsync(Guid id, CancellationToken token) =>
        db.CashMovements.FirstOrDefaultAsync(m => m.Id == id, token);

    public void Add(CashMovement movement) => db.CashMovements.Add(movement);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);

    private IQueryable<CashMovement> Matching(CashQuery query)
    {
        var movements = db.CashMovements.AsNoTracking();
        if (query.From is { } from)
            movements = movements.Where(m => m.Date >= from);
        if (query.To is { } to)
            movements = movements.Where(m => m.Date <= to);
        if (query.Type is { } type)
            movements = movements.Where(m => m.Type == type);
        if (query.Category is { } category)
            movements = movements.Where(m => m.Category == category);
        if (query.Method is { } method)
            movements = method == PaymentMethod.Transfer
                ? movements.Where(m => m.Method == PaymentMethod.Transfer || m.Method == PaymentMethod.Qr)
                : movements.Where(m => m.Method == method);
        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = TextNormalizer.Normalize(query.Search);
            movements = movements.Where(m => m.SearchText.Contains(search));
        }

        return movements;
    }
}
