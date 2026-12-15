using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/instructors")]
public class InstructorsController(InstructorService instructors) : ControllerBase
{
    [HttpGet]
    public Task<List<InstructorResponse>> List(CancellationToken token) => instructors.ListAsync(token);

    [HttpGet("{id:guid}")]
    public Task<InstructorResponse> Get(Guid id, CancellationToken token) => instructors.GetAsync(id, token);

    [HttpPost]
    [Authorize(Roles = nameof(EmployeeRole.Admin))]
    public async Task<IActionResult> Create(InstructorRequest request, CancellationToken token) =>
        StatusCode(StatusCodes.Status201Created, await instructors.CreateAsync(request, token));

    [HttpPut("{id:guid}")]
    [Authorize(Roles = nameof(EmployeeRole.Admin))]
    public Task<InstructorResponse> Update(Guid id, InstructorRequest request, CancellationToken token) =>
        instructors.UpdateAsync(id, request, token);

    [HttpPut("{id:guid}/schedule")]
    [Authorize(Roles = nameof(EmployeeRole.Admin))]
    public Task<InstructorResponse> Schedule(Guid id, InstructorScheduleRequest request, CancellationToken token) =>
        instructors.SetScheduleAsync(id, request, token);

    [HttpPut("{id:guid}/offers")]
    [Authorize(Roles = nameof(EmployeeRole.Admin))]
    public Task<InstructorResponse> Offers(Guid id, InstructorOffersRequest request, CancellationToken token) =>
        instructors.SetOffersAsync(id, request, token);

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = nameof(EmployeeRole.Admin))]
    public async Task<IActionResult> Deactivate(Guid id, CancellationToken token)
    {
        await instructors.DeactivateAsync(id, token);
        return NoContent();
    }
}

[ApiController]
[Route("api/classes")]
public class ClassesController(ClassService classes, ClassQueryService queries) : ControllerBase
{
    [HttpGet]
    public Task<List<ClassSessionResponse>> Sessions([FromQuery] DateOnly from, [FromQuery] DateOnly to, CancellationToken token) =>
        queries.SessionsAsync(from, to, token);

    [HttpGet("availability")]
    public Task<ClassDayResponse> Availability([FromQuery] Guid instructorId, [FromQuery] DateOnly date, CancellationToken token) =>
        classes.AvailabilityAsync(instructorId, date, false, token);

    [HttpPost("enrollments")]
    [Idempotent]
    public async Task<IActionResult> Enroll(ClassEnrollRequest request, CancellationToken token)
    {
        var outcome = await classes.EnrollAsync(request, false, false, token);
        return StatusCode(StatusCodes.Status201Created, await queries.DescribeAsync(outcome, token));
    }

    [HttpDelete("enrollments/{id:guid}")]
    public async Task<IActionResult> CancelEnrollment(Guid id, CancellationToken token)
    {
        await classes.CancelEnrollmentAsync(id, null, false, token);
        return NoContent();
    }

    [HttpPost("sessions/{id:guid}/cancel")]
    public async Task<IActionResult> CancelSession(Guid id, CancellationToken token)
    {
        await classes.CancelSessionAsync(id, token);
        return NoContent();
    }
}

[ApiController]
[Route("api/agent/classes")]
[Authorize(Policy = AgentAuthentication.Policy)]
public class AgentClassesController(ClassService classes, ClassQueryService queries) : ControllerBase
{
    [HttpGet("instructors")]
    public Task<List<AgentInstructorResponse>> Instructors(CancellationToken token) => queries.AgentInstructorsAsync(token);

    [HttpGet("availability")]
    public Task<ClassDayResponse> Availability([FromQuery] Guid instructorId, [FromQuery] DateOnly date, CancellationToken token) =>
        classes.AvailabilityAsync(instructorId, date, true, token);

    [HttpPost("bookings")]
    [Idempotent]
    public async Task<IActionResult> Book(ClassEnrollRequest request, CancellationToken token)
    {
        var outcome = await classes.EnrollAsync(request, true, true, token);
        return StatusCode(StatusCodes.Status201Created, await queries.AgentDescribeAsync(outcome, token));
    }

    [HttpPost("bookings/lookup")]
    public Task<List<AgentClassBookingResponse>> Lookup(AgentPhoneRequest request, CancellationToken token) =>
        queries.LookupAsync(request.Phone, token);

    [HttpPost("bookings/{id:guid}/cancel")]
    public async Task<IActionResult> Cancel(Guid id, AgentPhoneRequest request, CancellationToken token)
    {
        await classes.CancelEnrollmentAsync(id, request.Phone, true, token);
        return NoContent();
    }
}
