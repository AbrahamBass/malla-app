using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Repositories;

public interface IPublicDirectoryRepository
{
    Task<DirectorySource> LoadAsync(CancellationToken token);
}

public class PublicDirectoryRepository(AppDbContext db) : IPublicDirectoryRepository
{
    public async Task<DirectorySource> LoadAsync(CancellationToken token)
    {
        var profiles = await db.PublicProfiles.IgnoreQueryFilters().AsNoTracking()
            .Where(p => p.IsPublished && !p.HiddenByPlatform).ToListAsync(token);
        var ids = profiles.Select(p => p.BusinessId).ToList();
        var names = await db.Businesses.AsNoTracking().Where(b => ids.Contains(b.Id)).ToDictionaryAsync(b => b.Id, b => b.Name, token);
        var subscriptions = await db.Subscriptions.AsNoTracking().Where(s => ids.Contains(s.BusinessId)).ToDictionaryAsync(s => s.BusinessId, token);
        var courts = await db.Courts.IgnoreQueryFilters().AsNoTracking()
            .Where(c => ids.Contains(c.BusinessId) && c.IsActive && c.ShowOnLanding).ToListAsync(token);
        var images = await db.StoredImages.IgnoreQueryFilters().AsNoTracking()
            .Where(i => ids.Contains(i.BusinessId) && (i.Owner == ImageOwner.Court || i.Owner == ImageOwner.Center)).ToListAsync(token);
        var schedules = await db.WeeklySchedules.IgnoreQueryFilters().AsNoTracking().Where(s => ids.Contains(s.BusinessId)).ToListAsync(token);
        return new DirectorySource(profiles, names, subscriptions, courts, images, schedules);
    }
}
