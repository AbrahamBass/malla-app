using Sportta.Api.Contracts;
using Sportta.Api.Models;

namespace Sportta.Api.Services;

public record DirectorySource(
    IReadOnlyList<PublicProfile> Profiles,
    IReadOnlyDictionary<Guid, string> BusinessNames,
    IReadOnlyDictionary<Guid, Subscription> Subscriptions,
    IReadOnlyList<Court> Courts,
    IReadOnlyList<StoredImage> Images,
    IReadOnlyList<WeeklySchedule> Schedules);

public record CenterEntry(
    PublicProfile Profile,
    string Name,
    IReadOnlyList<PublicSport> Sports,
    IReadOnlyList<PublicCourt> Courts,
    IReadOnlyList<PublicPhoto> Photos,
    IReadOnlyList<PublicHours> Hours,
    string SearchText)
{
    public int? PriceFrom => Courts.Count == 0 ? null : Courts.Min(c => c.PricePerHour);

    public PublicCover? Cover =>
        (Photos.FirstOrDefault() ?? Courts.SelectMany(c => c.Photos).FirstOrDefault()) is { } photo
            ? new PublicCover(photo.Url400, photo.Url800)
            : null;
}

public static class PublicDirectory
{
    public const int MaxPageSize = 24;

    public static IReadOnlyList<CenterEntry> Build(DirectorySource source, DateTimeOffset now, Func<StoredImage, PublicPhoto> photo)
    {
        var entries = new List<CenterEntry>();
        foreach (var profile in source.Profiles)
        {
            if (!IsOpenForBusiness(profile, source, now))
                continue;
            var courts = CourtsOf(profile.BusinessId, source, photo);
            if (courts.Count == 0)
                continue;
            var name = source.BusinessNames.GetValueOrDefault(profile.BusinessId) ?? profile.Slug;
            var sports = SportsOf(courts);
            entries.Add(new CenterEntry(
                profile, name, sports, courts, CenterPhotos(profile.BusinessId, source, photo), HoursOf(profile.BusinessId, source),
                TextNormalizer.Normalize($"{name} {profile.City} {profile.Address} {string.Join(' ', sports.Select(s => s.Label))}")));
        }

        return entries.OrderBy(e => e.Name, StringComparer.OrdinalIgnoreCase).ThenBy(e => e.Profile.Slug).ToList();
    }

    public static IReadOnlyList<CenterEntry> Filter(IEnumerable<CenterEntry> entries, string? citySlug, string? sportKey, string? text)
    {
        var tokens = TextNormalizer.Normalize(text ?? "").Split(' ', StringSplitOptions.RemoveEmptyEntries);
        return entries
            .Where(e => string.IsNullOrWhiteSpace(citySlug) || e.Profile.CitySlug == citySlug.Trim().ToLowerInvariant())
            .Where(e => string.IsNullOrWhiteSpace(sportKey) || e.Sports.Any(s => s.Key == sportKey.Trim().ToLowerInvariant()))
            .Where(e => tokens.All(e.SearchText.Contains))
            .ToList();
    }

    public static PublicCenterSummary Summarize(CenterEntry entry) => new(
        entry.Profile.Slug, entry.Name, entry.Profile.City, entry.Profile.CitySlug, entry.Profile.Address,
        entry.Sports, entry.PriceFrom, entry.Courts.Count, entry.Cover);

    public static PublicCenterDetail Detail(CenterEntry entry) => new(
        entry.Profile.Slug, entry.Name, entry.Profile.City, entry.Profile.CitySlug, entry.Profile.Address,
        entry.Profile.Description, entry.Sports, entry.Profile.Whatsapp, WhatsappUrl(entry), MapsUrl(entry),
        entry.Photos, entry.Courts, entry.Hours);

    public static PublicFilters Filters(IReadOnlyList<CenterEntry> entries)
    {
        var cities = entries.GroupBy(e => e.Profile.CitySlug)
            .Select(g => new PublicCityFilter(
                g.GroupBy(e => e.Profile.City).OrderByDescending(c => c.Count()).ThenBy(c => c.Key).First().Key, g.Key, g.Count()))
            .OrderBy(c => c.City, StringComparer.OrdinalIgnoreCase).ToList();
        var sports = entries.SelectMany(e => e.Sports.Select(s => (Entry: e, Sport: s))).GroupBy(x => x.Sport.Key)
            .Select(g => new PublicSportFilter(g.Key, g.First().Sport.Label, g.Select(x => x.Entry).Distinct().Count()))
            .OrderBy(s => s.Label, StringComparer.OrdinalIgnoreCase).ToList();
        return new PublicFilters(cities, sports);
    }

    public static string WhatsappUrl(CenterEntry entry) =>
        $"https://wa.me/{entry.Profile.Whatsapp}?text={Uri.EscapeDataString($"Hola, quiero reservar en {entry.Name}")}";

    public static string MapsUrl(CenterEntry entry) =>
        $"https://www.google.com/maps/search/?api=1&query={Uri.EscapeDataString($"{entry.Name}, {entry.Profile.Address}, {entry.Profile.City}")}";

    private static bool IsOpenForBusiness(PublicProfile profile, DirectorySource source, DateTimeOffset now) =>
        profile.IsPublished && !profile.HiddenByPlatform && profile.CitySlug.Length > 0
        && source.Subscriptions.TryGetValue(profile.BusinessId, out var subscription) && subscription.AccessAt(now).AllowsUse;

    private static List<PublicCourt> CourtsOf(Guid businessId, DirectorySource source, Func<StoredImage, PublicPhoto> photo) =>
        source.Courts.Where(c => c.BusinessId == businessId && c.IsActive && c.ShowOnLanding)
            .OrderBy(c => c.Name, StringComparer.OrdinalIgnoreCase)
            .Select(court => new PublicCourt(
                court.Name, court.Category, court.PricePerHour,
                source.Images.Where(i => i.Owner == ImageOwner.Court && i.OwnerId == court.Id).OrderBy(i => i.Position).Select(photo).ToList()))
            .Where(c => c.Photos.Count > 0)
            .ToList();

    private static List<PublicPhoto> CenterPhotos(Guid businessId, DirectorySource source, Func<StoredImage, PublicPhoto> photo) =>
        source.Images.Where(i => i.BusinessId == businessId && i.Owner == ImageOwner.Center).OrderBy(i => i.Position).Select(photo).ToList();

    private static List<PublicHours> HoursOf(Guid businessId, DirectorySource source) =>
        source.Schedules.Where(s => s.BusinessId == businessId && s.IsActive)
            .OrderBy(s => Weeks.Position(s.Weekday))
            .Select(s => new PublicHours(s.Weekday, s.OpensAt, s.ClosesAt)).ToList();

    private static List<PublicSport> SportsOf(IEnumerable<PublicCourt> courts) =>
        courts.GroupBy(c => Slugs.Of(c.Category))
            .Select(g => new PublicSport(g.Key, g.GroupBy(c => c.Category).OrderByDescending(x => x.Count()).ThenBy(x => x.Key).First().Key))
            .OrderBy(s => s.Label, StringComparer.OrdinalIgnoreCase).ToList();
}
