using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface ICourtRepository
{
    Task<List<Court>> ListActiveAsync(CancellationToken token);
    Task<Court?> FindActiveAsync(Guid id, CancellationToken token);
    Task<bool> PaymentPolicyExistsAsync(Guid id, CancellationToken token);
    void Add(Court court);
    Task SaveAsync(CancellationToken token);
}

public class CourtRepository(AppDbContext db) : ICourtRepository
{
    public Task<List<Court>> ListActiveAsync(CancellationToken token) =>
        db.Courts.AsNoTracking().Where(c => c.IsActive).OrderBy(c => c.Name).ToListAsync(token);

    public Task<Court?> FindActiveAsync(Guid id, CancellationToken token) =>
        db.Courts.FirstOrDefaultAsync(c => c.Id == id && c.IsActive, token);

    public Task<bool> PaymentPolicyExistsAsync(Guid id, CancellationToken token) =>
        db.PaymentPolicies.AnyAsync(p => p.Id == id && p.IsActive, token);

    public void Add(Court court) => db.Courts.Add(court);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}
