using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface IPublicProfileRepository
{
    Task<PublicProfile?> FindAsync(CancellationToken token);
    Task<PublicProfile?> FindOfBusinessAsync(Guid businessId, CancellationToken token);
    Task<bool> SlugTakenAsync(string citySlug, string slug, Guid exceptBusinessId, CancellationToken token);
    Task<Court?> FindCourtAsync(Guid courtId, CancellationToken token);
    Task<string?> BusinessNameAsync(CancellationToken token);
    void Add(PublicProfile profile);
    Task SaveAsync(CancellationToken token);
}

public class PublicProfileRepository(AppDbContext db) : IPublicProfileRepository
{
    public Task<PublicProfile?> FindAsync(CancellationToken token) => db.PublicProfiles.FirstOrDefaultAsync(token);

    public Task<PublicProfile?> FindOfBusinessAsync(Guid businessId, CancellationToken token) =>
        db.PublicProfiles.IgnoreQueryFilters().FirstOrDefaultAsync(p => p.BusinessId == businessId, token);

    public Task<bool> SlugTakenAsync(string citySlug, string slug, Guid exceptBusinessId, CancellationToken token) =>
        db.PublicProfiles.IgnoreQueryFilters()
            .AnyAsync(p => p.CitySlug == citySlug && p.Slug == slug && p.BusinessId != exceptBusinessId, token);

    public Task<Court?> FindCourtAsync(Guid courtId, CancellationToken token) =>
        db.Courts.FirstOrDefaultAsync(c => c.Id == courtId && c.IsActive, token);

    public async Task<string?> BusinessNameAsync(CancellationToken token) =>
        (await db.Businesses.AsNoTracking().FirstOrDefaultAsync(b => b.Id == db.CurrentBusinessId, token))?.Name;

    public void Add(PublicProfile profile) => db.PublicProfiles.Add(profile);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}
