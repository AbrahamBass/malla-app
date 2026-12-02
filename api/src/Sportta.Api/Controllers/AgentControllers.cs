using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/agent-token")]
[Authorize(Roles = nameof(EmployeeRole.Admin))]
public class AgentTokenController(AgentTokenService tokens) : ControllerBase
{
    [HttpGet]
    public Task<AgentTokenStatusResponse> Status(CancellationToken token) => tokens.StatusAsync(token);

    [HttpPost]
    public Task<AgentTokenResponse> Regenerate(CancellationToken token) => tokens.RegenerateAsync(token);
}

[ApiController]
[Route("api/agent")]
[Authorize(Policy = AgentAuthentication.Policy)]
public class AgentController(AgentTokenService tokens) : ControllerBase
{
    [HttpGet("me")]
    public Task<AgentProfileResponse> Profile(CancellationToken token) => tokens.ProfileAsync(token);
}
