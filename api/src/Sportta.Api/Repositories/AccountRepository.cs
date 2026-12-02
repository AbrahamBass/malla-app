using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface IAccountRepository
{
    Task<bool> UsernameExistsAsync(string username, CancellationToken token);
    Task<Employee?> FindForSignInAsync(string username, CancellationToken token);
    Task<Employee?> FindEmployeeAsync(Guid id, CancellationToken token);
    Task<Business?> FindBusinessAsync(Guid id, CancellationToken token);
    Task<Business?> FindBusinessByAgentTokenAsync(string tokenHash, CancellationToken token);
    void Add(Business business, Employee owner);
    Task SaveAsync(CancellationToken token);
}

public class AccountRepository(AppDbContext db) : IAccountRepository
{
    public Task<bool> UsernameExistsAsync(string username, CancellationToken token) =>
        db.Employees.IgnoreQueryFilters().AnyAsync(e => e.Username == username, token);

    public Task<Employee?> FindForSignInAsync(string username, CancellationToken token) =>
        db.Employees.IgnoreQueryFilters().AsNoTracking()
            .FirstOrDefaultAsync(e => e.Username == username && e.IsActive, token);

    public Task<Employee?> FindEmployeeAsync(Guid id, CancellationToken token) =>
        db.Employees.AsNoTracking().FirstOrDefaultAsync(e => e.Id == id && e.IsActive, token);

    public Task<Business?> FindBusinessAsync(Guid id, CancellationToken token) =>
        db.Businesses.FirstOrDefaultAsync(b => b.Id == id, token);

    public Task<Business?> FindBusinessByAgentTokenAsync(string tokenHash, CancellationToken token) =>
        db.Businesses.AsNoTracking().FirstOrDefaultAsync(b => b.AgentTokenHash == tokenHash, token);

    public void Add(Business business, Employee owner)
    {
        db.Businesses.Add(business);
        db.Employees.Add(owner);
    }

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}
