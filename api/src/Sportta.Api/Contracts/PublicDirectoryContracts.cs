using System.ComponentModel.DataAnnotations;

namespace Sportta.Api.Contracts;

public record PublicCentersQuery(
    [StringLength(80)] string? City,
    [StringLength(60)] string? Sport,
    [StringLength(80)] string? Q,
    [Range(1, 100_000)] int Page = 1,
    [Range(1, 24)] int PageSize = 12);

public record PublicSport(string Key, string Label);

public record PublicCover(string Url400, string Url800);

public record PublicPhoto(string Url400, string Url800, string Url1600);

public record PublicCenterSummary(
    string Slug,
    string Name,
    string City,
    string CitySlug,
    string Address,
    IReadOnlyList<PublicSport> Sports,
    int? PriceFrom,
    int CourtCount,
    PublicCover? Cover);

public record PublicCenterPage(IReadOnlyList<PublicCenterSummary> Items, int Total);

public record PublicCourt(string Name, string Category, int PricePerHour, IReadOnlyList<PublicPhoto> Photos);

public record PublicHours(DayOfWeek Weekday, TimeOnly OpensAt, TimeOnly ClosesAt);

public record PublicCenterDetail(
    string Slug,
    string Name,
    string City,
    string CitySlug,
    string Address,
    string Description,
    IReadOnlyList<PublicSport> Sports,
    string Whatsapp,
    string WhatsappUrl,
    string MapsUrl,
    IReadOnlyList<PublicPhoto> Photos,
    IReadOnlyList<PublicCourt> Courts,
    IReadOnlyList<PublicHours> Hours);

public record PublicCityFilter(string City, string CitySlug, int Centers);

public record PublicSportFilter(string Key, string Label, int Centers);

public record PublicFilters(IReadOnlyList<PublicCityFilter> Cities, IReadOnlyList<PublicSportFilter> Sports);

public record PublicSlug(string CitySlug, string Slug, DateTimeOffset UpdatedAt);
