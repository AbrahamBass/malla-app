using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/platform")]
[Authorize(Roles = AppClaims.PlatformRole)]
public class PlatformController(PlatformService platform) : ControllerBase
{
    [HttpGet("businesses")]
    public Task<List<PlatformBusinessResponse>> List(CancellationToken token) => platform.ListAsync(token);

    [HttpGet("businesses/{id:guid}")]
    public Task<PlatformBusinessDetailResponse> Detail(Guid id, CancellationToken token) => platform.GetAsync(id, token);

    [HttpPost("businesses")]
    public async Task<IActionResult> Create(CreateBusinessRequest request, CancellationToken token) =>
        StatusCode(StatusCodes.Status201Created, await platform.CreateBusinessAsync(request, Actor(), token));

    [HttpPost("businesses/{id:guid}/extend-trial")]
    public Task<PlatformBusinessDetailResponse> ExtendTrial(Guid id, ExtendTrialRequest request, CancellationToken token) =>
        platform.ExtendTrialAsync(id, request.Days, Actor(), token);

    [HttpPost("businesses/{id:guid}/payments")]
    [Idempotent]
    public Task<PlatformBusinessDetailResponse> RegisterPayment(Guid id, ManualPaymentRequest request, CancellationToken token) =>
        platform.RegisterPaymentAsync(id, request, Actor(), token);

    [HttpPost("businesses/{id:guid}/hide-listing")]
    public Task<PlatformBusinessDetailResponse> HideListing(Guid id, CancellationToken token) =>
        platform.SetListingHiddenAsync(id, true, Actor(), token);

    [HttpPost("businesses/{id:guid}/show-listing")]
    public Task<PlatformBusinessDetailResponse> ShowListing(Guid id, CancellationToken token) =>
        platform.SetListingHiddenAsync(id, false, Actor(), token);

    [HttpPost("businesses/{id:guid}/suspend")]
    public Task<PlatformBusinessDetailResponse> Suspend(Guid id, CancellationToken token) =>
        platform.SuspendAsync(id, Actor(), token);

    [HttpPost("businesses/{id:guid}/reactivate")]
    public Task<PlatformBusinessDetailResponse> Reactivate(Guid id, CancellationToken token) =>
        platform.ReactivateAsync(id, Actor(), token);

    private Guid Actor() => Guid.Parse(User.FindFirst(AppClaims.Subject)!.Value);
}
