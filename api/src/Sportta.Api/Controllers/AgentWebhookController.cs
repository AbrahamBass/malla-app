using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/agent-webhook")]
[Authorize(Roles = nameof(EmployeeRole.Admin))]
public class AgentWebhookController(AgentWebhookService webhook) : ControllerBase
{
    [HttpGet]
    public Task<AgentWebhookStatusResponse> Status(CancellationToken token) => webhook.StatusAsync(token);

    [HttpPut]
    public Task<AgentWebhookResponse> Save(AgentWebhookRequest request, CancellationToken token) =>
        webhook.SaveAsync(request, token);

    [HttpDelete]
    public async Task<IActionResult> Remove(CancellationToken token)
    {
        await webhook.RemoveAsync(token);
        return NoContent();
    }
}
