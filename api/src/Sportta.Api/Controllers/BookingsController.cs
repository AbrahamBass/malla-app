using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/bookings")]
public class BookingsController(BookingService bookings, BookingPaymentService payments) : ControllerBase
{
    [HttpGet]
    public Task<List<BookingResponse>> List([FromQuery] DateOnly from, [FromQuery] DateOnly to, CancellationToken token) =>
        bookings.ListAsync(from, to, token);

    [HttpGet("{id:guid}")]
    public Task<BookingDetailResponse> Detail(Guid id, CancellationToken token) => payments.GetAsync(id, token);

    [HttpPost("{id:guid}/payments")]
    public async Task<IActionResult> AddPayment(Guid id, AddPaymentRequest request, CancellationToken token) =>
        StatusCode(StatusCodes.Status201Created, await payments.AddAsync(id, request, token));

    [HttpGet("free-hours")]
    public Task<List<CourtHoursResponse>> FreeHours([FromQuery] DateOnly date, CancellationToken token) =>
        bookings.FreeHoursAsync(date, token);

    [HttpPost]
    [Idempotent]
    public async Task<IActionResult> Create(BookingRequest request, CancellationToken token) =>
        StatusCode(StatusCodes.Status201Created, await bookings.CreateAsync(request, token));

    [HttpPost("{id:guid}/status")]
    public async Task<IActionResult> ChangeStatus(Guid id, BookingStatusRequest request, CancellationToken token)
    {
        await bookings.ChangeStatusAsync(id, request.Status, token);
        return NoContent();
    }
}
