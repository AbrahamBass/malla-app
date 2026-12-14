using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class PublicProfileService(
    IPublicProfileRepository profiles,
    ICourtRepository courts,
    IImageRepository images,
    ImageService imageService,
    ITenantContext tenant,
    IConfiguration configuration,
    TimeProvider clock,
    ILogger<PublicProfileService> logger)
{
    private const string DefaultLandingUrl = "http://localhost:4321";

    public async Task<PublicProfileResponse> GetAsync(CancellationToken token)
    {
        var profile = await profiles.FindAsync(token) ?? await DraftAsync(token);
        return await DescribeAsync(profile, token);
    }

    public async Task<PublicProfileResponse> UpdateAsync(PublicProfileRequest request, CancellationToken token)
    {
        var existing = await profiles.FindAsync(token);
        var profile = existing ?? await DraftAsync(token);
        profile.City = request.City.Trim();
        profile.CitySlug = profile.City.Length > 0 ? Slugs.Of(profile.City) : "";
        profile.Address = request.Address.Trim();
        profile.Description = request.Description.Trim();
        profile.Whatsapp = PublicProfileRules.NormalizeWhatsapp(request.Whatsapp);
        if (request.IsPublished)
            await EnsureCanPublishAsync(profile, token);
        profile.IsPublished = request.IsPublished;
        profile.UpdatedAt = clock.GetUtcNow();
        await EnsureSlugAsync(profile, token);
        if (existing is null)
            profiles.Add(profile);
        await profiles.SaveAsync(token);
        logger.LogInformation("Public profile of business {BusinessId} saved, published {IsPublished}", profile.BusinessId, profile.IsPublished);
        return await DescribeAsync(profile, token);
    }

    public async Task<PublicProfileResponse> SetCourtVisibilityAsync(Guid courtId, bool show, CancellationToken token)
    {
        var court = await profiles.FindCourtAsync(courtId, token)
            ?? throw DomainException.NotFound("COURT_NOT_FOUND", "La cancha no existe.");
        court.ShowOnLanding = show;
        await profiles.SaveAsync(token);
        var profile = await profiles.FindAsync(token) ?? await DraftAsync(token);
        return await DescribeAsync(profile, token);
    }

    private async Task EnsureCanPublishAsync(PublicProfile profile, CancellationToken token)
    {
        if (profile.HiddenByPlatform)
            throw DomainException.Conflict("LISTING_HIDDEN", "Tu centro fue ocultado por la plataforma. Escríbenos para revisarlo.");
        var missing = PublicProfileRules.Missing(profile, await CourtViewsAsync(token));
        if (missing.Count > 0)
            throw new DomainException("PROFILE_INCOMPLETE", "Faltan datos para publicar tu centro.", StatusCodes.Status409Conflict)
            {
                Extensions = new Dictionary<string, object?> { ["missing"] = missing }
            };
    }

    private async Task EnsureSlugAsync(PublicProfile profile, CancellationToken token)
    {
        var baseSlug = Slugs.Of(await profiles.BusinessNameAsync(token) ?? "centro");
        var keep = profile.Slug.Length > 0 && !await profiles.SlugTakenAsync(profile.CitySlug, profile.Slug, BusinessId(), token);
        if (keep)
            return;
        var slug = baseSlug;
        for (var suffix = 2; await profiles.SlugTakenAsync(profile.CitySlug, slug, BusinessId(), token); suffix++)
            slug = $"{baseSlug}-{suffix}";
        profile.Slug = slug;
    }

    private async Task<PublicProfile> DraftAsync(CancellationToken token) =>
        new() { Slug = Slugs.Of(await profiles.BusinessNameAsync(token) ?? "centro") };

    private async Task<List<ProfileCourtView>> CourtViewsAsync(CancellationToken token)
    {
        var active = await courts.ListActiveAsync(token);
        var photos = (await images.OfOwnersAsync(ImageOwner.Court, token)).GroupBy(i => i.OwnerId).ToDictionary(g => g.Key, g => g.Count());
        return active.Select(court => new ProfileCourtView(court, photos.GetValueOrDefault(court.Id))).ToList();
    }

    private async Task<PublicProfileResponse> DescribeAsync(PublicProfile profile, CancellationToken token)
    {
        var views = await CourtViewsAsync(token);
        var allImages = await images.OfOwnersAsync(ImageOwner.Court, token);
        var missing = PublicProfileRules.Missing(profile, views);
        var center = (await images.OfOwnersAsync(ImageOwner.Center, token)).Select(imageService.Describe).ToList();
        var courtResponses = views.Select(view => new ProfileCourtResponse(
            view.Court.Id, view.Court.Name, view.Court.Category, view.Court.ShowOnLanding,
            allImages.Where(i => i.OwnerId == view.Court.Id).Select(imageService.Describe).ToList())).ToList();
        return new PublicProfileResponse(
            profile.Slug, profile.City, profile.Address, profile.Description, profile.Whatsapp, profile.IsPublished,
            profile.HiddenByPlatform, PublicUrl(profile), missing.Count == 0, missing, center, courtResponses);
    }

    private string? PublicUrl(PublicProfile profile)
    {
        if (!profile.IsPublished || profile.HiddenByPlatform || profile.CitySlug.Length == 0)
            return null;
        var landing = (configuration["App:LandingUrl"] ?? DefaultLandingUrl).TrimEnd('/');
        return $"{landing}/centros/{profile.CitySlug}/{profile.Slug}";
    }

    private Guid BusinessId() => tenant.BusinessId ?? throw new InvalidOperationException("A tenant is required.");
}
