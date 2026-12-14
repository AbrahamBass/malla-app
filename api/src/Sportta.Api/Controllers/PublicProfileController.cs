using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/public-profile")]
[Authorize(Roles = nameof(EmployeeRole.Admin))]
public class PublicProfileController(PublicProfileService profile) : ControllerBase
{
    [HttpGet]
    public Task<PublicProfileResponse> Get(CancellationToken token) => profile.GetAsync(token);

    [HttpPut]
    public Task<PublicProfileResponse> Update(PublicProfileRequest request, CancellationToken token) =>
        profile.UpdateAsync(request, token);

    [HttpPut("courts/{courtId:guid}")]
    public Task<PublicProfileResponse> ShowCourt(Guid courtId, CourtVisibilityRequest request, CancellationToken token) =>
        profile.SetCourtVisibilityAsync(courtId, request.ShowOnLanding, token);
}
