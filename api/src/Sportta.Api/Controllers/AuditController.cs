using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/audit")]
[Authorize(Roles = nameof(EmployeeRole.Admin))]
public class AuditController(IAuditRepository audit) : ControllerBase
{
    [HttpGet]
    public Task<AuditPageResponse> Page([FromQuery] AuditQuery query, CancellationToken token) =>
        audit.PageAsync(query, token);
}
