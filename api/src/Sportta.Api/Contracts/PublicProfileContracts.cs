using System.ComponentModel.DataAnnotations;
using Sportta.Api.Models;

namespace Sportta.Api.Contracts;

public record PublicProfileRequest(
    [Required, StringLength(80)] string City,
    [StringLength(80)] string? Department,
    [Required, StringLength(200)] string Address,
    [Range(-90, 90)] double? Latitude,
    [Range(-180, 180)] double? Longitude,
    [Required, StringLength(1000)] string Description,
    [Required, Length(1, 6)] IReadOnlyList<string> Sports,
    [Required, StringLength(30)] string Whatsapp,
    bool IsListed);

public record PhotoResponse(Guid Id, int Position, string Url400, string Url800, string Url1600);

public record PublicProfileResponse(
    string Slug,
    string? City,
    string? Department,
    string? Address,
    double? Latitude,
    double? Longitude,
    string? Description,
    IReadOnlyList<string> Sports,
    string? Whatsapp,
    bool IsListed,
    ListingStatus Status,
    string? RejectionReason,
    IReadOnlyList<PhotoResponse> Photos,
    string? PublicUrl,
    bool CanSubmit,
    IReadOnlyList<string> Missing);

public record PhotoOrderRequest([Required] IReadOnlyList<Guid> Ids);

public record PlatformProfileQuery(
    ListingStatus? Status,
    [Range(1, 100_000)] int Page = 1,
    [Range(1, 100)] int PageSize = 20);

public record PlatformProfileResponse(
    Guid Id,
    string BusinessName,
    string Slug,
    string? City,
    ListingStatus Status,
    bool IsListed,
    int Photos,
    DateTimeOffset? SubmittedAt,
    string? RejectionReason);

public record PlatformProfilePage(IReadOnlyList<PlatformProfileResponse> Items, int Total);

public record RejectProfileRequest([Required, StringLength(300)] string Reason);

public record PublicCentersQuery(
    [StringLength(80)] string? City,
    [StringLength(40)] string? Sport,
    [StringLength(80)] string? Q,
    [Range(1, 100_000)] int Page = 1,
    [Range(1, 24)] int PageSize = 12);

public record PublicCover(string Url400, string Url800);

public record PublicCenterSummary(
    string Slug,
    string Name,
    string City,
    string CitySlug,
    string Address,
    IReadOnlyList<string> Sports,
    int? PriceFrom,
    int CourtCount,
    PublicCover? Cover);

public record PublicCenterPage(IReadOnlyList<PublicCenterSummary> Items, int Total);

public record PublicCity(string City, string CitySlug, int Centers);

public record PublicCourt(string Name, string Category, int PricePerHour);

public record PublicHours(DayOfWeek Weekday, TimeOnly OpensAt, TimeOnly ClosesAt);

public record PublicPhoto(string Url400, string Url800, string Url1600);

public record PublicCenterDetail(
    string Slug,
    string Name,
    string City,
    string CitySlug,
    string? Department,
    string Address,
    double? Latitude,
    double? Longitude,
    string MapsUrl,
    string Description,
    IReadOnlyList<string> Sports,
    string Whatsapp,
    string WhatsappUrl,
    IReadOnlyList<PublicPhoto> Photos,
    IReadOnlyList<PublicCourt> Courts,
    IReadOnlyList<PublicHours> Hours);
