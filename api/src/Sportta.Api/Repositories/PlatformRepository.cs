using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public record BusinessRow(Business Business, Subscription? Subscription, string? OwnerUsername, PublicProfile? Profile);

public interface IPlatformRepository
{
    Task<List<BusinessRow>> ListAsync(CancellationToken token);
    Task<BusinessRow?> FindAsync(Guid businessId, CancellationToken token);
    Task<List<SubscriptionEvent>> EventsAsync(Guid businessId, int limit, CancellationToken token);
}

public class PlatformRepository(AppDbContext db) : IPlatformRepository
{
    private const int MaxBusinesses = 500;

    public async Task<List<BusinessRow>> ListAsync(CancellationToken token)
    {
        var businesses = await db.Businesses.AsNoTracking()
            .OrderByDescending(b => b.CreatedAt).Take(MaxBusinesses).ToListAsync(token);
        var ids = businesses.Select(b => b.Id).ToList();
        var subscriptions = await db.Subscriptions.AsNoTracking()
            .Where(s => ids.Contains(s.BusinessId)).ToDictionaryAsync(s => s.BusinessId, token);
        var owners = await Owners(ids, token);
        var profiles = await db.PublicProfiles.IgnoreQueryFilters().AsNoTracking()
            .Where(p => ids.Contains(p.BusinessId)).ToDictionaryAsync(p => p.BusinessId, token);
        return businesses
            .Select(b => new BusinessRow(b, subscriptions.GetValueOrDefault(b.Id), owners.GetValueOrDefault(b.Id), profiles.GetValueOrDefault(b.Id)))
            .ToList();
    }

    public async Task<BusinessRow?> FindAsync(Guid businessId, CancellationToken token)
    {
        var business = await db.Businesses.AsNoTracking().FirstOrDefaultAsync(b => b.Id == businessId, token);
        if (business is null)
            return null;
        var subscription = await db.Subscriptions.AsNoTracking().FirstOrDefaultAsync(s => s.BusinessId == businessId, token);
        var owners = await Owners([businessId], token);
        var profile = await db.PublicProfiles.IgnoreQueryFilters().AsNoTracking().FirstOrDefaultAsync(p => p.BusinessId == businessId, token);
        return new BusinessRow(business, subscription, owners.GetValueOrDefault(businessId), profile);
    }

    public Task<List<SubscriptionEvent>> EventsAsync(Guid businessId, int limit, CancellationToken token) =>
        db.SubscriptionEvents.AsNoTracking().Where(e => e.BusinessId == businessId)
            .OrderByDescending(e => e.OccurredAt).ThenByDescending(e => e.Id).Take(limit).ToListAsync(token);

    private async Task<Dictionary<Guid, string>> Owners(List<Guid> businessIds, CancellationToken token)
    {
        var admins = await db.Employees.IgnoreQueryFilters().AsNoTracking()
            .Where(e => businessIds.Contains(e.BusinessId) && e.Role == EmployeeRole.Admin)
            .Select(e => new { e.BusinessId, e.Id, e.Username }).ToListAsync(token);
        return admins.GroupBy(a => a.BusinessId)
            .ToDictionary(g => g.Key, g => g.OrderBy(a => a.Id).First().Username);
    }
}
