using System.Text.RegularExpressions;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Storage;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public partial class PublicProfileService(
    IPublicProfileRepository profiles,
    IAccountRepository accounts,
    ITenantContext tenant,
    IPhotoStorage storage,
    IConfiguration configuration,
    TimeProvider clock,
    ILogger<PublicProfileService> logger)
{
    private const int MaxPhotos = 8;
    private const int MaxSportLength = 30;
    private const char Separator = '|';

    public async Task<PublicProfileResponse> GetAsync(CancellationToken token) =>
        Describe(await CurrentAsync(token));

    public async Task<PublicProfileResponse> SaveAsync(PublicProfileRequest request, CancellationToken token)
    {
        var profile = await CurrentAsync(token);
        var sports = NormalizeSports(request.Sports);
        profile.City = request.City.Trim();
        profile.CitySlug = Slugs.Of(profile.City);
        profile.Department = string.IsNullOrWhiteSpace(request.Department) ? null : request.Department.Trim();
        profile.Address = request.Address.Trim();
        profile.Latitude = request.Latitude;
        profile.Longitude = request.Longitude;
        profile.Description = request.Description.Trim();
        profile.Sports = string.Join(Separator, sports);
        profile.SportKeys = $"{Separator}{string.Join(Separator, sports.Select(TextNormalizer.Normalize))}{Separator}";
        profile.Whatsapp = NormalizeWhatsapp(request.Whatsapp);
        profile.IsListed = request.IsListed;
        profile.UpdatedAt = clock.GetUtcNow();
        profile.SearchText = TextNormalizer.Normalize(
            $"{await BusinessNameAsync(token)} {profile.City} {profile.Department} {profile.Address} {string.Join(' ', sports)}");
        await profiles.SaveAsync(token);
        return Describe(profile);
    }

    public async Task<PublicProfileResponse> SubmitAsync(CancellationToken token)
    {
        var profile = await CurrentAsync(token);
        if (profile.Status is ListingStatus.PendingReview or ListingStatus.Published)
            return Describe(profile);
        if (Missing(profile).Count > 0)
            throw DomainException.Conflict("PROFILE_INCOMPLETE", "Completa los datos del perfil antes de enviarlo a revisión.");
        profile.Status = ListingStatus.PendingReview;
        profile.RejectionReason = null;
        profile.SubmittedAt = clock.GetUtcNow();
        await profiles.SaveAsync(token);
        return Describe(profile);
    }

    public async Task<PhotoResponse> AddPhotoAsync(IFormFile file, CancellationToken token)
    {
        var profile = await CurrentAsync(token);
        if (profile.Photos.Count >= MaxPhotos)
            throw new DomainException("PHOTO_LIMIT", $"Máximo {MaxPhotos} fotos.");
        if (file.Length > PhotoProcessor.MaxBytes)
            throw new DomainException("PHOTO_TOO_LARGE", "Cada foto debe pesar máximo 5 MB.");
        await using var stream = file.OpenReadStream();
        using var memory = new MemoryStream();
        await stream.CopyToAsync(memory, token);
        var processed = PhotoProcessor.Process(memory.ToArray());

        var id = Guid.CreateVersion7();
        var key = $"{profile.BusinessId:N}/{id:N}";
        foreach (var (width, data) in processed.Sizes)
            await storage.SaveAsync(PhotoProcessor.PathOf(key, width), data, token);
        var photo = new ProfilePhoto
        {
            Id = id,
            ProfileId = profile.Id,
            Key = key,
            Position = profile.Photos.Count == 0 ? 0 : profile.Photos.Max(p => p.Position) + 1
        };
        profiles.Add(photo);
        await profiles.SaveAsync(token);
        return Describe(photo);
    }

    public async Task DeletePhotoAsync(Guid id, CancellationToken token)
    {
        var profile = await CurrentAsync(token);
        var photo = profile.Photos.FirstOrDefault(p => p.Id == id)
            ?? throw DomainException.NotFound("PHOTO_NOT_FOUND", "La foto no existe.");
        profiles.Remove(photo);
        await profiles.SaveAsync(token);
        await RemoveFilesAsync(photo.Key, token);
    }

    public async Task<PublicProfileResponse> ReorderAsync(PhotoOrderRequest request, CancellationToken token)
    {
        var profile = await CurrentAsync(token);
        var current = profile.Photos.Select(p => p.Id).Order().ToList();
        if (!request.Ids.Order().SequenceEqual(current))
            throw new DomainException("INVALID_ORDER", "El orden debe incluir todas las fotos.");
        for (var index = 0; index < request.Ids.Count; index++)
            profile.Photos.Single(p => p.Id == request.Ids[index]).Position = index;
        await profiles.SaveAsync(token);
        return Describe(profile);
    }

    private async Task<PublicProfile> CurrentAsync(CancellationToken token)
    {
        var existing = await profiles.FindAsync(token);
        if (existing is not null)
            return existing;
        var profile = new PublicProfile { Slug = await NewSlugAsync(token) };
        profiles.Add(profile);
        await profiles.SaveAsync(token);
        logger.LogInformation("Public profile created for business {BusinessId}", tenant.BusinessId);
        return profile;
    }

    private async Task<string> NewSlugAsync(CancellationToken token)
    {
        var baseSlug = Slugs.Of(await BusinessNameAsync(token));
        var slug = baseSlug;
        for (var attempt = 2; await profiles.SlugExistsAsync(slug, token); attempt++)
            slug = $"{baseSlug}-{attempt}";
        return slug;
    }

    private async Task<string> BusinessNameAsync(CancellationToken token) =>
        (await accounts.FindBusinessAsync(tenant.BusinessId ?? Guid.Empty, token))?.Name ?? "";

    private async Task RemoveFilesAsync(string key, CancellationToken token)
    {
        try
        {
            await storage.DeleteAsync([.. PhotoProcessor.Widths.Select(width => PhotoProcessor.PathOf(key, width))], token);
        }
        catch (HttpRequestException exception)
        {
            logger.LogWarning(exception, "Photo files of {Key} could not be removed", key);
        }
    }

    private static List<string> NormalizeSports(IReadOnlyList<string> sports)
    {
        var cleaned = sports.Select(s => s.Replace(Separator, ' ').Trim()).Where(s => s.Length > 0)
            .DistinctBy(TextNormalizer.Normalize).ToList();
        if (cleaned.Count == 0 || cleaned.Any(s => s.Length > MaxSportLength))
            throw new DomainException("INVALID_SPORT", "Indica entre 1 y 6 deportes de máximo 30 caracteres.");
        return cleaned;
    }

    private static string NormalizeWhatsapp(string value)
    {
        var digits = NonDigits().Replace(value, "");
        if (digits.Length is < 10 or > 15)
            throw new DomainException("INVALID_PHONE", "El WhatsApp debe tener entre 10 y 15 dígitos.");
        return digits.Length == 10 ? $"57{digits}" : digits;
    }

    private static List<string> Missing(PublicProfile profile)
    {
        var missing = new List<string>();
        if (string.IsNullOrWhiteSpace(profile.City)) missing.Add("city");
        if (string.IsNullOrWhiteSpace(profile.Address)) missing.Add("address");
        if (string.IsNullOrWhiteSpace(profile.Description)) missing.Add("description");
        if (string.IsNullOrWhiteSpace(profile.Whatsapp)) missing.Add("whatsapp");
        if (profile.Sports.Length == 0) missing.Add("sport");
        if (profile.Photos.Count == 0) missing.Add("photo");
        return missing;
    }

    private PublicProfileResponse Describe(PublicProfile profile)
    {
        var missing = Missing(profile);
        var isVisible = profile is { Status: ListingStatus.Published, IsListed: true, CitySlug: not null };
        var landing = (configuration["App:LandingUrl"] ?? "").TrimEnd('/');
        return new PublicProfileResponse(
            profile.Slug, profile.City, profile.Department, profile.Address, profile.Latitude, profile.Longitude,
            profile.Description, profile.Sports.Split(Separator, StringSplitOptions.RemoveEmptyEntries), profile.Whatsapp,
            profile.IsListed, profile.Status, profile.RejectionReason,
            [.. profile.Photos.OrderBy(p => p.Position).Select(Describe)],
            isVisible ? $"{landing}/centros/{profile.CitySlug}/{profile.Slug}" : null,
            missing.Count == 0 && profile.Status is ListingStatus.Draft or ListingStatus.Rejected,
            missing);
    }

    private PhotoResponse Describe(ProfilePhoto photo) => new(
        photo.Id, photo.Position,
        storage.UrlOf(PhotoProcessor.PathOf(photo.Key, 400)),
        storage.UrlOf(PhotoProcessor.PathOf(photo.Key, 800)),
        storage.UrlOf(PhotoProcessor.PathOf(photo.Key, 1600)));

    [GeneratedRegex(@"\D")]
    private static partial Regex NonDigits();
}

public class PlatformProfileService(IDirectoryRepository directory, ITenantContext tenant, TimeProvider clock, ILogger<PlatformProfileService> logger)
{
    public Task<PlatformProfilePage> PageAsync(PlatformProfileQuery query, CancellationToken token) =>
        directory.PlatformPageAsync(query, token);

    public async Task ApproveAsync(Guid id, CancellationToken token)
    {
        var profile = await PendingAsync(id, token);
        profile.Status = ListingStatus.Published;
        profile.PublishedAt = clock.GetUtcNow();
        profile.RejectionReason = null;
        await SaveAsync(profile, "approved", token);
    }

    public async Task RejectAsync(Guid id, string reason, CancellationToken token)
    {
        var profile = await PendingAsync(id, token);
        profile.Status = ListingStatus.Rejected;
        profile.RejectionReason = reason.Trim();
        await SaveAsync(profile, "rejected", token);
    }

    public async Task UnpublishAsync(Guid id, CancellationToken token)
    {
        var profile = await FindAsync(id, token);
        if (profile.Status != ListingStatus.Published)
            throw DomainException.Conflict("INVALID_STATE", "El perfil no está publicado.");
        profile.Status = ListingStatus.Draft;
        await SaveAsync(profile, "unpublished", token);
    }

    private async Task<PublicProfile> PendingAsync(Guid id, CancellationToken token)
    {
        var profile = await FindAsync(id, token);
        return profile.Status == ListingStatus.PendingReview
            ? profile
            : throw DomainException.Conflict("INVALID_STATE", "El perfil no está pendiente de revisión.");
    }

    private async Task<PublicProfile> FindAsync(Guid id, CancellationToken token) =>
        await directory.FindForModerationAsync(id, token)
            ?? throw DomainException.NotFound("PROFILE_NOT_FOUND", "El perfil no existe.");

    private async Task SaveAsync(PublicProfile profile, string outcome, CancellationToken token)
    {
        profile.UpdatedAt = clock.GetUtcNow();
        tenant.Use(profile.BusinessId);
        await directory.SaveAsync(token);
        logger.LogInformation("Public profile {ProfileId} {Outcome}", profile.Id, outcome);
    }
}
