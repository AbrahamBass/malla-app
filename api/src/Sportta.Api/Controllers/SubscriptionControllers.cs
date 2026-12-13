using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Repositories;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/subscription")]
public class SubscriptionController(SubscriptionBillingService billing) : ControllerBase
{
    [HttpGet]
    [Authorize(Roles = "Admin,Receptionist")]
    public Task<SubscriptionStatusResponse> Status(CancellationToken token) => billing.StatusAsync(token);

    [HttpPost("charge")]
    [Authorize(Roles = "Admin")]
    public Task<SubscriptionChargeResponse> Charge(CancellationToken token) => billing.ChargeAsync(token);

    [HttpPost("verify")]
    [Authorize(Roles = "Admin")]
    public Task<SubscriptionStatusResponse> Verify(CancellationToken token) => billing.VerifyNowAsync(token);

    [HttpGet("invoices")]
    [Authorize(Roles = "Admin")]
    public Task<List<InvoiceResponse>> Invoices(CancellationToken token) => billing.InvoicesAsync(token);
}

[ApiController]
[Route("api/webhooks/factus-platform")]
[AllowAnonymous]
public class SubscriptionWebhookController(
    ITenantContext tenant,
    PlatformPayments platformPayments,
    ISubscriptionRepository subscriptions,
    IJobQueue jobs) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Receive([FromQuery] string key, FactusWebhook notification, CancellationToken token)
    {
        if (!platformPayments.IsWebhookKey(key))
            return Unauthorized();
        var reference = notification.Data?.ReferenceCode;
        var charge = reference is null ? null : await subscriptions.FindChargeByReferenceAsync(reference, token);
        if (charge is null)
            return Ok();
        tenant.Use(charge.BusinessId);
        jobs.Enqueue(SubscriptionBillingService.JobType, new VerifyCharge(charge.Id, false), TimeSpan.Zero, SubscriptionBillingService.MaxAttempts);
        await subscriptions.SaveAsync(token);
        return Ok();
    }
}
