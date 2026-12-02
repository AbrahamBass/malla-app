using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/cash-movements")]
public class CashMovementsController(CashService cash) : ControllerBase
{
    [HttpGet]
    public Task<List<CashMovementResponse>> List([FromQuery] DateOnly? from, [FromQuery] DateOnly? to, CancellationToken token) =>
        cash.ListAsync(from, to, token);

    [HttpPost]
    [Idempotent]
    public async Task<IActionResult> Register(CashMovementRequest request, CancellationToken token) =>
        StatusCode(StatusCodes.Status201Created, await cash.RegisterAsync(request, token));

    [HttpPost("{id:guid}/void")]
    public async Task<IActionResult> Void(Guid id, VoidMovementRequest request, CancellationToken token)
    {
        await cash.VoidAsync(id, request.Reason, token);
        return NoContent();
    }
}
