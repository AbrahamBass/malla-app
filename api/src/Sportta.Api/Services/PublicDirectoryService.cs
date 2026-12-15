using Microsoft.Extensions.Caching.Memory;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Images;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class PublicDirectoryService(
    IServiceScopeFactory scopes,
    IMemoryCache cache,
    IImageStore store,
    IConfiguration configuration,
    TimeProvider clock)
{
    private const string CacheKey = "public-directory";
    private const int DefaultCacheSeconds = 60;

    public async Task<PublicCenterPage> CentersAsync(PublicCentersQuery query, CancellationToken token)
    {
        var matches = PublicDirectory.Filter(await EntriesAsync(token), query.City, query.Sport, query.Q);
        var page = matches.Skip((query.Page - 1) * query.PageSize).Take(query.PageSize).Select(PublicDirectory.Summarize).ToList();
        return new PublicCenterPage(page, matches.Count);
    }

    public async Task<PublicCenterDetail> CenterAsync(string citySlug, string slug, CancellationToken token)
    {
        var entry = (await EntriesAsync(token)).FirstOrDefault(e =>
            e.Profile.CitySlug == citySlug.ToLowerInvariant() && e.Profile.Slug == slug.ToLowerInvariant());
        return entry is null
            ? throw DomainException.NotFound("CENTER_NOT_FOUND", "El centro no existe.")
            : PublicDirectory.Detail(entry);
    }

    public async Task<PublicFilters> FiltersAsync(CancellationToken token) => PublicDirectory.Filters(await EntriesAsync(token));

    public async Task<List<PublicSlug>> SlugsAsync(CancellationToken token) =>
        (await EntriesAsync(token)).Select(e => new PublicSlug(e.Profile.CitySlug, e.Profile.Slug, e.Profile.UpdatedAt)).ToList();

    private async Task<IReadOnlyList<CenterEntry>> EntriesAsync(CancellationToken token)
    {
        var seconds = configuration.GetValue("Public:CacheSeconds", DefaultCacheSeconds);
        if (seconds <= 0)
            return await BuildAsync(token);
        return (await cache.GetOrCreateAsync(CacheKey, async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromSeconds(seconds);
            return await BuildAsync(token);
        }))!;
    }

    private async Task<IReadOnlyList<CenterEntry>> BuildAsync(CancellationToken token)
    {
        await using var scope = scopes.CreateAsyncScope();
        var source = await scope.ServiceProvider.GetRequiredService<IPublicDirectoryRepository>().LoadAsync(token);
        return PublicDirectory.Build(source, clock.GetUtcNow(), Photo);
    }

    private PublicPhoto Photo(StoredImage image) =>
        new(store.UrlFor(image.FilePath, 400), store.UrlFor(image.FilePath, 800), store.UrlFor(image.FilePath, 1600));
}
