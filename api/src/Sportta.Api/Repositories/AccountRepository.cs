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
    Task<Employee?> FindEmployeeForUpdateAsync(Guid id, CancellationToken token);
    Task<PlatformAdmin?> FindPlatformAdminForSignInAsync(string username, CancellationToken token);
    Task<PlatformAdmin?> FindPlatformAdminAsync(Guid id, CancellationToken token);
    Task<PlatformAdmin?> FindPlatformAdminForUpdateAsync(Guid id, CancellationToken token);
    Task<bool> HasPlatformAdminAsync(CancellationToken token);
    Task<bool> PlatformUsernameExistsAsync(string username, CancellationToken token);
    void Add(Business business, Employee owner);
    void Add(PlatformAdmin admin);
    Task SaveAsync(CancellationToken token);
}

public class AccountRepository(AppDbContext db) : IAccountRepository
{
    public async Task<bool> UsernameExistsAsync(string username, CancellationToken token) =>
        await db.Employees.IgnoreQueryFilters().AnyAsync(e => e.Username == username, token)
        || await PlatformUsernameExistsAsync(username, token);

    public Task<bool> PlatformUsernameExistsAsync(string username, CancellationToken token) =>
        db.PlatformAdmins.AnyAsync(a => a.Username == username, token);

    public Task<Employee?> FindEmployeeForUpdateAsync(Guid id, CancellationToken token) =>
        db.Employees.IgnoreQueryFilters().FirstOrDefaultAsync(e => e.Id == id && e.IsActive, token);

    public Task<PlatformAdmin?> FindPlatformAdminForSignInAsync(string username, CancellationToken token) =>
        db.PlatformAdmins.AsNoTracking().FirstOrDefaultAsync(a => a.Username == username && a.IsActive, token);

    public Task<PlatformAdmin?> FindPlatformAdminAsync(Guid id, CancellationToken token) =>
        db.PlatformAdmins.AsNoTracking().FirstOrDefaultAsync(a => a.Id == id && a.IsActive, token);

    public Task<PlatformAdmin?> FindPlatformAdminForUpdateAsync(Guid id, CancellationToken token) =>
        db.PlatformAdmins.FirstOrDefaultAsync(a => a.Id == id && a.IsActive, token);

    public Task<bool> HasPlatformAdminAsync(CancellationToken token) => db.PlatformAdmins.AnyAsync(token);

    public void Add(PlatformAdmin admin) => db.PlatformAdmins.Add(admin);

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
