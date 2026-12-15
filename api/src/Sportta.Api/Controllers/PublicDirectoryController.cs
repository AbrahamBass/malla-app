using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/public")]
[AllowAnonymous]
[EnableRateLimiting(PublicRateLimit.Policy)]
public class PublicDirectoryController(PublicDirectoryService directory) : ControllerBase
{
    [HttpGet("centers")]
    public async Task<PublicCenterPage> Centers([FromQuery] PublicCentersQuery query, CancellationToken token)
    {
        Cacheable();
        return await directory.CentersAsync(query, token);
    }

    [HttpGet("centers/{citySlug}/{slug}")]
    public async Task<PublicCenterDetail> Center(string citySlug, string slug, CancellationToken token)
    {
        var detail = await directory.CenterAsync(citySlug, slug, token);
        Cacheable();
        return detail;
    }

    [HttpGet("filters")]
    public async Task<PublicFilters> Filters(CancellationToken token)
    {
        Cacheable();
        return await directory.FiltersAsync(token);
    }

    [HttpGet("slugs")]
    public async Task<List<PublicSlug>> Slugs(CancellationToken token)
    {
        Cacheable();
        return await directory.SlugsAsync(token);
    }

    private void Cacheable() => Response.Headers.CacheControl = PublicRateLimit.CacheControl;
}
