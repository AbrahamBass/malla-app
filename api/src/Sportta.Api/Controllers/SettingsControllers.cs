using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/payment-policies")]
[Authorize(Roles = nameof(EmployeeRole.Admin))]
public class PaymentPoliciesController(PaymentPolicyService policies) : ControllerBase
{
    [HttpGet]
    public Task<List<PaymentPolicyResponse>> List(CancellationToken token) => policies.ListAsync(token);

    [HttpPost]
    [Idempotent]
    public async Task<IActionResult> Create(PaymentPolicyRequest request, CancellationToken token) =>
        StatusCode(StatusCodes.Status201Created, await policies.CreateAsync(request, token));

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken token)
    {
        await policies.DeactivateAsync(id, token);
        return NoContent();
    }
}

[ApiController]
[Route("api/employees")]
[Authorize(Roles = nameof(EmployeeRole.Admin))]
public class EmployeesController(EmployeeService employees) : ControllerBase
{
    [HttpGet]
    public Task<List<EmployeeResponse>> List(CancellationToken token) => employees.ListAsync(token);

    [HttpPost]
    public async Task<IActionResult> Create(EmployeeRequest request, CancellationToken token) =>
        StatusCode(StatusCodes.Status201Created, await employees.CreateAsync(request, token));

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken token)
    {
        if (!Guid.TryParse(User.FindFirst(AppClaims.Subject)?.Value, out var requestedBy))
            return Forbid();
        await employees.DeactivateAsync(id, requestedBy, token);
        return NoContent();
    }
}

[ApiController]
[Route("api/availability")]
public class AvailabilityController(AvailabilityService availability) : ControllerBase
{
    [HttpGet]
    public Task<AvailabilityResponse> Get(CancellationToken token) => availability.GetAsync(token);

    [HttpPut("schedule")]
    [Authorize(Roles = nameof(EmployeeRole.Admin))]
    public Task<AvailabilityResponse> SaveSchedule(ScheduleRequest request, CancellationToken token) =>
        availability.SaveScheduleAsync(request, token);

    [HttpPost("exceptions")]
    [Authorize(Roles = nameof(EmployeeRole.Admin))]
    public Task<AvailabilityResponse> Block(ExceptionsRequest request, CancellationToken token) =>
        availability.BlockAsync(request, token);

    [HttpDelete("exceptions")]
    [Authorize(Roles = nameof(EmployeeRole.Admin))]
    public Task<AvailabilityResponse> Unblock(
        [FromQuery] DateOnly date, [FromQuery] TimeOnly? from, [FromQuery] TimeOnly? to, CancellationToken token) =>
        availability.UnblockAsync(date, new DaySpan(from, to), token);
}

[ApiController]
[Route("api/rates")]
[Authorize(Roles = nameof(EmployeeRole.Admin))]
public class RatesController(RateService rates) : ControllerBase
{
    [HttpGet]
    public Task<List<RateDto>> List(CancellationToken token) => rates.ListAsync(token);

    [HttpPost]
    [Idempotent]
    public Task<List<RateDto>> Create(RatesRequest request, CancellationToken token) =>
        rates.CreateAsync(request, token);

    [HttpDelete]
    public Task<List<RateDto>> Delete([FromQuery] RateKey key, CancellationToken token) =>
        rates.RemoveAsync(key, token);
}
