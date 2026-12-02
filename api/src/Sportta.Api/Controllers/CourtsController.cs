using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/courts")]
public class CourtsController(CourtService courts) : ControllerBase
{
    [HttpGet]
    public Task<List<CourtResponse>> List(CancellationToken token) => courts.ListAsync(token);

    [HttpPost]
    [Idempotent]
    [Authorize(Roles = nameof(EmployeeRole.Admin))]
    public async Task<IActionResult> Create(CourtRequest request, CancellationToken token) =>
        StatusCode(StatusCodes.Status201Created, await courts.CreateAsync(request, token));

    [HttpPut("{id:guid}")]
    [Authorize(Roles = nameof(EmployeeRole.Admin))]
    public Task<CourtResponse> Update(Guid id, CourtRequest request, CancellationToken token) =>
        courts.UpdateAsync(id, request, token);

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = nameof(EmployeeRole.Admin))]
    public async Task<IActionResult> Delete(Guid id, CancellationToken token)
    {
        await courts.DeactivateAsync(id, token);
        return NoContent();
    }
}
