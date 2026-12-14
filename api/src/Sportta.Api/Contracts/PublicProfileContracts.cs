using System.ComponentModel.DataAnnotations;

namespace Sportta.Api.Contracts;

public record PublicProfileRequest(
    [StringLength(80)] string City,
    [StringLength(200)] string Address,
    [StringLength(1000)] string Description,
    [StringLength(30)] string Whatsapp,
    bool IsPublished);

public record CourtVisibilityRequest(bool ShowOnLanding);

public record ProfileCourtResponse(Guid CourtId, string Name, string Category, bool ShowOnLanding, IReadOnlyList<ImageResponse> Photos);

public record PublicProfileResponse(
    string Slug,
    string City,
    string Address,
    string Description,
    string Whatsapp,
    bool IsPublished,
    bool HiddenByPlatform,
    string? PublicUrl,
    bool CanPublish,
    IReadOnlyList<string> Missing,
    IReadOnlyList<ImageResponse> CenterPhotos,
    IReadOnlyList<ProfileCourtResponse> Courts);
