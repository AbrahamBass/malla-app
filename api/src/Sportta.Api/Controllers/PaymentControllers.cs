using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http.Timeouts;
using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;
using Sportta.Api.Repositories;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/payment-gateway")]
[Authorize(Roles = nameof(EmployeeRole.Admin))]
public class PaymentGatewayController(PaymentGatewayService gateway) : ControllerBase
{
    [HttpGet]
    public Task<GatewayStatusResponse> Status(CancellationToken token) => gateway.StatusAsync(token);

    [HttpPut]
    public Task<GatewayWebhookResponse> Save(GatewayRequest request, CancellationToken token) =>
        gateway.SaveAsync(request, token);
}

[ApiController]
[Route("api/webhooks/factus")]
[AllowAnonymous]
public class FactusWebhookController(
    ITenantContext tenant,
    PaymentGatewayService gateway,
    IPaymentRepository payments,
    IJobQueue jobs) : ControllerBase
{
    [HttpPost("{businessId:guid}")]
    public async Task<IActionResult> Receive(Guid businessId, [FromQuery] string key, FactusWebhook notification, CancellationToken token)
    {
        tenant.Use(businessId);
        if (!await gateway.IsWebhookKeyAsync(key, token))
            return Unauthorized();
        var reference = notification.Data?.ReferenceCode;
        var payment = reference is null ? null : await payments.FindByReferenceAsync(reference, token);
        if (payment is null)
            return Ok();
        jobs.Enqueue(PaymentSettlement.JobType, new VerifyPayment(payment.Id, false), TimeSpan.Zero, PaymentSettlement.MaxAttempts);
        await payments.SaveAsync(token);
        return Ok();
    }
}

[ApiController]
[Route("api/agent")]
[Authorize(Policy = AgentAuthentication.Policy)]
public class AgentBookingsController(AgentBookingService agent) : ControllerBase
{
    private const int ChargeTimeoutMilliseconds = 25_000;

    [HttpGet("availability")]
    public Task<List<AgentCourtResponse>> Availability([FromQuery] DateOnly date, CancellationToken token) =>
        agent.AvailabilityAsync(date, token);

    [HttpPost("customers/lookup")]
    public Task<CustomerResponse> FindCustomer(PhoneRequest request, CancellationToken token) =>
        agent.FindCustomerAsync(request.Phone, token);

    [HttpPost("customers")]
    public Task<CustomerResponse> RegisterCustomer(CustomerRequest request, CancellationToken token) =>
        agent.RegisterCustomerAsync(request, token);

    [HttpPost("bookings")]
    [Idempotent]
    [RequestTimeout(ChargeTimeoutMilliseconds)]
    public async Task<IActionResult> Create(AgentBookingRequest request, CancellationToken token) =>
        StatusCode(StatusCodes.Status201Created, await agent.CreateAsync(request, token));

    [HttpPost("bookings/lookup")]
    public Task<List<AgentBookingResponse>> Upcoming(PhoneRequest request, CancellationToken token) =>
        agent.UpcomingAsync(request.Phone, token);

    [HttpGet("bookings/{id:guid}")]
    public Task<AgentBookingResponse> Get(Guid id, CancellationToken token) => agent.GetAsync(id, token);

    [HttpPost("bookings/{id:guid}/confirm")]
    public Task<AgentBookingResponse> Confirm(Guid id, PhoneRequest request, CancellationToken token) =>
        agent.ConfirmAsync(id, request.Phone, token);

    [HttpPost("bookings/{id:guid}/cancel")]
    public Task<AgentBookingResponse> Cancel(Guid id, PhoneRequest request, CancellationToken token) =>
        agent.CancelAsync(id, request.Phone, token);

    [HttpGet("pending-confirmations")]
    public Task<List<PendingConfirmationResponse>> PendingConfirmations([FromQuery] DateOnly date, CancellationToken token) =>
        agent.PendingConfirmationsAsync(date, token);
}
