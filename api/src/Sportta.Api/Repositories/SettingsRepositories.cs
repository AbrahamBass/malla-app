using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface IPaymentPolicyRepository
{
    Task<List<PaymentPolicy>> ListActiveAsync(CancellationToken token);
    Task<PaymentPolicy?> FindActiveAsync(Guid id, CancellationToken token);
    Task<bool> IsUsedAsync(Guid id, CancellationToken token);
    void Add(PaymentPolicy policy);
    Task SaveAsync(CancellationToken token);
}

public class PaymentPolicyRepository(AppDbContext db) : IPaymentPolicyRepository
{
    public Task<List<PaymentPolicy>> ListActiveAsync(CancellationToken token) =>
        db.PaymentPolicies.AsNoTracking().Where(p => p.IsActive).OrderBy(p => p.Name).ToListAsync(token);

    public Task<PaymentPolicy?> FindActiveAsync(Guid id, CancellationToken token) =>
        db.PaymentPolicies.FirstOrDefaultAsync(p => p.Id == id && p.IsActive, token);

    public Task<bool> IsUsedAsync(Guid id, CancellationToken token) =>
        db.Courts.AnyAsync(c => c.PaymentPolicyId == id && c.IsActive, token);

    public void Add(PaymentPolicy policy) => db.PaymentPolicies.Add(policy);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}

public record EmployeeStanding(bool IsActive, bool MustChangePassword);

public interface IEmployeeRepository
{
    Task<List<Employee>> ListActiveAsync(CancellationToken token);
    Task<Employee?> FindActiveAsync(Guid id, CancellationToken token);
    Task<bool> UsernameTakenAsync(string username, Guid? except, CancellationToken token);
    Task<EmployeeStanding?> StandingAsync(Guid id, CancellationToken token);
    void Add(Employee employee);
    Task SaveAsync(CancellationToken token);
}

public class EmployeeRepository(AppDbContext db) : IEmployeeRepository
{
    public Task<List<Employee>> ListActiveAsync(CancellationToken token) =>
        db.Employees.AsNoTracking().Where(e => e.IsActive).OrderBy(e => e.FullName).ToListAsync(token);

    public Task<Employee?> FindActiveAsync(Guid id, CancellationToken token) =>
        db.Employees.FirstOrDefaultAsync(e => e.Id == id && e.IsActive, token);

    public Task<bool> UsernameTakenAsync(string username, Guid? except, CancellationToken token) =>
        db.Employees.IgnoreQueryFilters().AnyAsync(e => e.Username == username && e.Id != except, token);

    public Task<EmployeeStanding?> StandingAsync(Guid id, CancellationToken token) =>
        db.Employees.IgnoreQueryFilters().AsNoTracking().Where(e => e.Id == id)
            .Select(e => new EmployeeStanding(e.IsActive, e.MustChangePassword)).FirstOrDefaultAsync(token);

    public void Add(Employee employee) => db.Employees.Add(employee);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}

public interface IAvailabilityRepository
{
    Task<Business> BusinessAsync(CancellationToken token);
    Task<List<WeeklySchedule>> WeekAsync(CancellationToken token);
    Task<List<AvailabilityException>> ExceptionsFromAsync(DateOnly from, CancellationToken token);
    void Add(WeeklySchedule day);
    void Add(AvailabilityException exception);
    void Remove(IEnumerable<AvailabilityException> exceptions);
    Task SaveAsync(CancellationToken token);
}

public class AvailabilityRepository(AppDbContext db) : IAvailabilityRepository
{
    public Task<Business> BusinessAsync(CancellationToken token) =>
        db.Businesses.SingleAsync(b => b.Id == db.CurrentBusinessId, token);

    public Task<List<WeeklySchedule>> WeekAsync(CancellationToken token) =>
        db.WeeklySchedules.ToListAsync(token);

    public Task<List<AvailabilityException>> ExceptionsFromAsync(DateOnly from, CancellationToken token) =>
        db.AvailabilityExceptions.Where(e => e.Date >= from)
            .OrderBy(e => e.Date).ThenBy(e => e.StartsAt).ToListAsync(token);

    public void Add(WeeklySchedule day) => db.WeeklySchedules.Add(day);

    public void Add(AvailabilityException exception) => db.AvailabilityExceptions.Add(exception);

    public void Remove(IEnumerable<AvailabilityException> exceptions) =>
        db.AvailabilityExceptions.RemoveRange(exceptions);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}

public interface IRateRepository
{
    Task<List<Rate>> ListAsync(CancellationToken token);
    void Add(Rate rate);
    void Remove(Rate rate);
    Task SaveAsync(CancellationToken token);
}

public class RateRepository(AppDbContext db) : IRateRepository
{
    public Task<List<Rate>> ListAsync(CancellationToken token) => db.Rates.ToListAsync(token);

    public void Add(Rate rate) => db.Rates.Add(rate);

    public void Remove(Rate rate) => db.Rates.Remove(rate);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}
