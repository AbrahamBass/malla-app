using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.RateLimiting;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Models;
using Sportta.Api.Repositories;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/public-profile")]
[Authorize(Roles = nameof(EmployeeRole.Admin))]
public class PublicProfileController(PublicProfileService profile) : ControllerBase
{
    private const long MaxRequestBytes = 6 * 1024 * 1024;

    [HttpGet]
    public Task<PublicProfileResponse> Get(CancellationToken token) => profile.GetAsync(token);

    [HttpPut]
    public Task<PublicProfileResponse> Save(PublicProfileRequest request, CancellationToken token) =>
        profile.SaveAsync(request, token);

    [HttpPost("submit")]
    public Task<PublicProfileResponse> Submit(CancellationToken token) => profile.SubmitAsync(token);

    [HttpPost("photos")]
    [RequestSizeLimit(MaxRequestBytes)]
    public async Task<IActionResult> AddPhoto(IFormFile file, CancellationToken token) =>
        StatusCode(StatusCodes.Status201Created, await profile.AddPhotoAsync(file, token));

    [HttpDelete("photos/{id:guid}")]
    public async Task<IActionResult> DeletePhoto(Guid id, CancellationToken token)
    {
        await profile.DeletePhotoAsync(id, token);
        return NoContent();
    }

    [HttpPut("photos/order")]
    public Task<PublicProfileResponse> Reorder(PhotoOrderRequest request, CancellationToken token) =>
        profile.ReorderAsync(request, token);
}

public class PlatformKeyFilter(IConfiguration configuration) : IAuthorizationFilter
{
    public const string Header = "X-Platform-Key";

    public void OnAuthorization(AuthorizationFilterContext context)
    {
        var expected = configuration["Platform:SignupKey"];
        var received = context.HttpContext.Request.Headers[Header].ToString();
        var isValid = !string.IsNullOrEmpty(expected)
            && System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(
                System.Text.Encoding.UTF8.GetBytes(expected), System.Text.Encoding.UTF8.GetBytes(received));
        if (!isValid)
            context.Result = new UnauthorizedResult();
    }
}

[ApiController]
[Route("api/platform/profiles")]
[AllowAnonymous]
[ServiceFilter(typeof(PlatformKeyFilter))]
public class PlatformProfilesController(PlatformProfileService platform) : ControllerBase
{
    [HttpGet]
    public Task<PlatformProfilePage> Page([FromQuery] PlatformProfileQuery query, CancellationToken token) =>
        platform.PageAsync(query, token);

    [HttpPost("{id:guid}/approve")]
    public async Task<IActionResult> Approve(Guid id, CancellationToken token)
    {
        await platform.ApproveAsync(id, token);
        return NoContent();
    }

    [HttpPost("{id:guid}/reject")]
    public async Task<IActionResult> Reject(Guid id, RejectProfileRequest request, CancellationToken token)
    {
        await platform.RejectAsync(id, request.Reason, token);
        return NoContent();
    }

    [HttpPost("{id:guid}/unpublish")]
    public async Task<IActionResult> Unpublish(Guid id, CancellationToken token)
    {
        await platform.UnpublishAsync(id, token);
        return NoContent();
    }
}

[ApiController]
[Route("api/public")]
[AllowAnonymous]
[EnableRateLimiting(PublicRateLimit.Policy)]
public class PublicDirectoryController(IDirectoryRepository directory) : ControllerBase
{
    private const string Cache = "public, max-age=60, s-maxage=300, stale-while-revalidate=600";

    [HttpGet("cities")]
    public async Task<List<PublicCity>> Cities(CancellationToken token)
    {
        Response.Headers.CacheControl = Cache;
        return await directory.CitiesAsync(token);
    }

    [HttpGet("centers")]
    public async Task<PublicCenterPage> Centers([FromQuery] PublicCentersQuery query, CancellationToken token)
    {
        Response.Headers.CacheControl = Cache;
        return await directory.CentersAsync(query, token);
    }

    [HttpGet("centers/{slug}")]
    public async Task<ActionResult<PublicCenterDetail>> Center(string slug, CancellationToken token)
    {
        var center = await directory.CenterAsync(slug, token);
        if (center is null)
            return NotFound();
        Response.Headers.CacheControl = Cache;
        return center;
    }
}
