using Microsoft.EntityFrameworkCore;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Storage;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface IPublicProfileRepository
{
    Task<PublicProfile?> FindAsync(CancellationToken token);
    Task<bool> SlugExistsAsync(string slug, CancellationToken token);
    void Add(PublicProfile profile);
    void Add(ProfilePhoto photo);
    void Remove(ProfilePhoto photo);
    Task SaveAsync(CancellationToken token);
}

public class PublicProfileRepository(AppDbContext db) : IPublicProfileRepository
{
    public Task<PublicProfile?> FindAsync(CancellationToken token) =>
        db.PublicProfiles.Include(p => p.Photos).FirstOrDefaultAsync(token);

    public Task<bool> SlugExistsAsync(string slug, CancellationToken token) =>
        db.PublicProfiles.IgnoreQueryFilters().AnyAsync(p => p.Slug == slug, token);

    public void Add(PublicProfile profile) => db.PublicProfiles.Add(profile);

    public void Add(ProfilePhoto photo) => db.ProfilePhotos.Add(photo);

    public void Remove(ProfilePhoto photo) => db.ProfilePhotos.Remove(photo);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}

public interface IDirectoryRepository
{
    Task<PlatformProfilePage> PlatformPageAsync(PlatformProfileQuery query, CancellationToken token);
    Task<PublicProfile?> FindForModerationAsync(Guid id, CancellationToken token);
    Task<List<PublicCity>> CitiesAsync(CancellationToken token);
    Task<PublicCenterPage> CentersAsync(PublicCentersQuery query, CancellationToken token);
    Task<PublicCenterDetail?> CenterAsync(string slug, CancellationToken token);
    Task SaveAsync(CancellationToken token);
}

public class DirectoryRepository(AppDbContext db, IPhotoStorage storage) : IDirectoryRepository
{
    private const char Separator = '|';

    public async Task<PlatformProfilePage> PlatformPageAsync(PlatformProfileQuery query, CancellationToken token)
    {
        var profiles = db.PublicProfiles.IgnoreQueryFilters().AsNoTracking().AsQueryable();
        if (query.Status is { } status)
            profiles = profiles.Where(p => p.Status == status);
        var total = await profiles.CountAsync(token);
        var items = await profiles
            .OrderBy(p => p.SubmittedAt ?? p.UpdatedAt).ThenBy(p => p.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(p => new PlatformProfileResponse(
                p.Id,
                db.Businesses.Where(b => b.Id == p.BusinessId).Select(b => b.Name).FirstOrDefault() ?? "",
                p.Slug,
                p.City,
                p.Status,
                p.IsListed,
                p.Photos.Count,
                p.SubmittedAt,
                p.RejectionReason))
            .ToListAsync(token);
        return new PlatformProfilePage(items, total);
    }

    public Task<PublicProfile?> FindForModerationAsync(Guid id, CancellationToken token) =>
        db.PublicProfiles.IgnoreQueryFilters().FirstOrDefaultAsync(p => p.Id == id, token);

    public async Task<List<PublicCity>> CitiesAsync(CancellationToken token)
    {
        var rows = await Visible().Select(p => new { p.City, p.CitySlug }).ToListAsync(token);
        return [.. rows
            .GroupBy(row => row.CitySlug!)
            .Select(group => new PublicCity(group.Min(row => row.City)!, group.Key, group.Count()))
            .OrderBy(city => city.City)];
    }

    public async Task<PublicCenterPage> CentersAsync(PublicCentersQuery query, CancellationToken token)
    {
        var matching = Matching(query);
        var total = await matching.CountAsync(token);
        var rows = await matching
            .OrderBy(p => p.SearchText).ThenBy(p => p.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(p => new
            {
                p.Slug,
                Name = db.Businesses.Where(b => b.Id == p.BusinessId).Select(b => b.Name).FirstOrDefault() ?? "",
                p.City,
                p.CitySlug,
                p.Address,
                p.Sports,
                PriceFrom = db.Courts.IgnoreQueryFilters().Where(c => c.BusinessId == p.BusinessId && c.IsActive).Min(c => (int?)c.PricePerHour),
                CourtCount = db.Courts.IgnoreQueryFilters().Count(c => c.BusinessId == p.BusinessId && c.IsActive),
                Cover = db.ProfilePhotos.IgnoreQueryFilters().Where(f => f.ProfileId == p.Id).OrderBy(f => f.Position).Select(f => f.Key).FirstOrDefault()
            })
            .ToListAsync(token);
        var items = rows.Select(r => new PublicCenterSummary(
            r.Slug, r.Name, r.City!, r.CitySlug!, r.Address!, SportsOf(r.Sports), r.PriceFrom, r.CourtCount,
            r.Cover is null ? null : new PublicCover(Url(r.Cover, 400), Url(r.Cover, 800)))).ToList();
        return new PublicCenterPage(items, total);
    }

    public async Task<PublicCenterDetail?> CenterAsync(string slug, CancellationToken token)
    {
        var profile = await Visible().Where(p => p.Slug == slug).Include(p => p.Photos).FirstOrDefaultAsync(token);
        if (profile is null)
            return null;
        var name = await db.Businesses.Where(b => b.Id == profile.BusinessId).Select(b => b.Name).FirstAsync(token);
        var courts = await db.Courts.IgnoreQueryFilters().AsNoTracking()
            .Where(c => c.BusinessId == profile.BusinessId && c.IsActive)
            .OrderBy(c => c.Name)
            .Select(c => new PublicCourt(c.Name, c.Category, c.PricePerHour))
            .ToListAsync(token);
        var schedule = await db.WeeklySchedules.IgnoreQueryFilters().AsNoTracking()
            .Where(s => s.BusinessId == profile.BusinessId && s.IsActive)
            .ToListAsync(token);
        var hours = schedule.OrderBy(s => Weeks.Position(s.Weekday))
            .Select(s => new PublicHours(s.Weekday, s.OpensAt, s.ClosesAt)).ToList();
        var photos = profile.Photos.OrderBy(p => p.Position)
            .Select(p => new PublicPhoto(Url(p.Key, 400), Url(p.Key, 800), Url(p.Key, 1600))).ToList();
        return new PublicCenterDetail(
            profile.Slug, name, profile.City!, profile.CitySlug!, profile.Department, profile.Address!,
            profile.Latitude, profile.Longitude, MapsUrl(profile), profile.Description ?? "", SportsOf(profile.Sports),
            profile.Whatsapp!, WhatsappUrl(profile.Whatsapp!, name), photos, courts, hours);
    }

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);

    private IQueryable<PublicProfile> Visible() =>
        db.PublicProfiles.IgnoreQueryFilters().AsNoTracking()
            .Where(p => p.Status == ListingStatus.Published && p.IsListed && p.CitySlug != null);

    private IQueryable<PublicProfile> Matching(PublicCentersQuery query)
    {
        var profiles = Visible();
        if (!string.IsNullOrWhiteSpace(query.City))
        {
            var city = Slugs.Of(query.City);
            profiles = profiles.Where(p => p.CitySlug == city);
        }

        if (!string.IsNullOrWhiteSpace(query.Sport))
        {
            var sport = TextNormalizer.Normalize(query.Sport);
            profiles = profiles.Where(p => p.SportKeys.Contains(sport));
        }

        if (!string.IsNullOrWhiteSpace(query.Q))
        {
            var text = TextNormalizer.Normalize(query.Q);
            profiles = profiles.Where(p => p.SearchText.Contains(text));
        }

        return profiles;
    }

    private string Url(string key, int width) => storage.UrlOf(PhotoProcessor.PathOf(key, width));

    private static List<string> SportsOf(string sports) =>
        [.. sports.Split(Separator, StringSplitOptions.RemoveEmptyEntries)];

    private static string MapsUrl(PublicProfile profile)
    {
        var query = profile.Latitude is { } lat && profile.Longitude is { } lng
            ? FormattableString.Invariant($"{lat},{lng}")
            : Uri.EscapeDataString($"{profile.Address}, {profile.City}");
        return $"https://www.google.com/maps/search/?api=1&query={query}";
    }

    private static string WhatsappUrl(string number, string name) =>
        $"https://wa.me/{number}?text={Uri.EscapeDataString($"Hola, quiero reservar una cancha en {name}")}";
}
