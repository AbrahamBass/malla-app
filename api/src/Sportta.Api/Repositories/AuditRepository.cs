using Microsoft.EntityFrameworkCore;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface IAuditRepository
{
    Task<AuditPageResponse> PageAsync(AuditQuery query, CancellationToken token);
}

public class AuditRepository(AppDbContext db) : IAuditRepository
{
    public async Task<AuditPageResponse> PageAsync(AuditQuery query, CancellationToken token)
    {
        var matching = Matching(query);
        var total = await matching.CountAsync(token);
        var items = await matching
            .OrderByDescending(e => e.CreatedAt).ThenByDescending(e => e.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(e => new AuditEventResponse(
                e.Id,
                e.CreatedAt,
                e.Action,
                e.EntityType,
                e.EntityId,
                e.Detail,
                e.EmployeeId,
                db.Employees.Where(employee => employee.Id == e.EmployeeId).Select(employee => employee.FullName).FirstOrDefault(),
                e.CorrelationId))
            .ToListAsync(token);
        return new AuditPageResponse(items, total);
    }

    private IQueryable<AuditEvent> Matching(AuditQuery query)
    {
        var events = db.AuditEvents.AsNoTracking();
        if (query.From is { } from)
            events = events.Where(e => e.CreatedAt >= new DateTimeOffset(from.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero));
        if (query.To is { } to)
            events = events.Where(e => e.CreatedAt < new DateTimeOffset(to.AddDays(1).ToDateTime(TimeOnly.MinValue), TimeSpan.Zero));
        if (!string.IsNullOrWhiteSpace(query.Action))
            events = events.Where(e => e.Action == query.Action);
        if (!string.IsNullOrWhiteSpace(query.EntityType))
            events = events.Where(e => e.EntityType == query.EntityType);
        if (query.EntityId is { } entityId)
            events = events.Where(e => e.EntityId == entityId);
        if (query.EmployeeId is { } employeeId)
            events = events.Where(e => e.EmployeeId == employeeId);
        return events;
    }
}
