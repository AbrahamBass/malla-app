using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Infrastructure.Payments;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class AgentBookingService(
    IBookingRepository bookings,
    IPaymentRepository payments,
    ICourtRepository courts,
    IPaymentPolicyRepository policies,
    IAvailabilityRepository availability,
    DayPlanner planner,
    BusinessCalendar calendar,
    PaymentGatewayService gateway,
    IFactusPayClient factus,
    IJobQueue jobs,
    TimeProvider clock,
    ILogger<AgentBookingService> logger)
{
    private const int MinimumCharge = 1000;
    private const int MaximumCharge = 12_100_000;
    private static readonly TimeSpan Hold = TimeSpan.FromMinutes(20);

    public async Task<List<AgentCourtResponse>> AvailabilityAsync(DateOnly date, CancellationToken token)
    {
        var plan = ForAgent(await planner.PlanAsync(date, token));
        var percentages = await PercentagesAsync(token);
        return [.. plan.Courts.Select(court => new AgentCourtResponse(
            court.Id,
            court.Name,
            court.Category,
            PercentageOf(court, percentages),
            plan.Context is { } day ? SlotPlanner.FreeHours(court, day) : []))];
    }

    public async Task<CustomerResponse> FindCustomerAsync(string phone, CancellationToken token)
    {
        var customer = await bookings.FindCustomerAsync(Phones.Normalize(phone), token) ?? throw CustomerNotFound();
        return new CustomerResponse(customer.Id, customer.FullName);
    }

    public async Task<CustomerResponse> RegisterCustomerAsync(CustomerRequest request, CancellationToken token)
    {
        var customer = await CustomerAsync(request.Phone, request.FullName, token);
        await bookings.SaveAsync(token);
        return new CustomerResponse(customer.Id, customer.FullName);
    }

    public async Task<AgentBookingResponse> CreateAsync(AgentBookingRequest request, CancellationToken token)
    {
        var plan = ForAgent(await planner.PlanAsync(request.Date, token));
        var court = plan.Courts.FirstOrDefault(c => c.Id == request.CourtId)
            ?? throw DomainException.NotFound("COURT_NOT_FOUND", "La cancha no existe.");
        var total = Quote(court, plan, request.StartHour, request.EndHour);
        var advance = Advance(total, PercentageOf(court, await PercentagesAsync(token)));
        var credentials = advance > 0 ? await gateway.CredentialsAsync(token) : null;
        await ReleaseAsync(plan.Expired, token);

        var customer = await CustomerAsync(request.CustomerPhone, request.CustomerName, token);
        var booking = new Booking
        {
            CourtId = court.Id,
            CustomerId = customer.Id,
            Date = request.Date,
            StartHour = request.StartHour,
            EndHour = request.EndHour,
            Source = BookingSource.Agent,
            TotalPrice = total,
            HoldExpiresAt = advance > 0 ? clock.GetUtcNow().Add(Hold) : null
        };
        bookings.Add(booking);
        var payment = advance > 0 ? RequestPayment(booking, advance) : null;
        await bookings.SaveAsync(token);
        logger.LogInformation("Agent booking {BookingId} created on court {CourtId}", booking.Id, court.Id);
        var charge = payment is null ? null : await ChargeAsync(credentials!, booking, payment, token);
        return Describe(booking, court.Name, charge);
    }

    public async Task<AgentBookingResponse> GetAsync(Guid id, CancellationToken token)
    {
        var booking = await payments.BookingAsync(id, token) ?? throw BookingNotFound();
        return await DescribeAsync(booking, token);
    }

    public async Task<List<AgentBookingResponse>> UpcomingAsync(string phone, CancellationToken token)
    {
        var today = calendar.Today(await availability.BusinessAsync(token));
        var result = new List<AgentBookingResponse>();
        foreach (var booking in await payments.UpcomingOfAsync(Phones.Normalize(phone), today, token))
            result.Add(await DescribeAsync(booking, token));
        return result;
    }

    public async Task<AgentBookingResponse> ConfirmAsync(Guid id, string phone, CancellationToken token)
    {
        var booking = await OwnedAsync(id, phone, token);
        if (booking.Status != BookingStatus.Pending)
            throw DomainException.Conflict("INVALID_STATUS", "La reserva no está pendiente de confirmación.");
        if (booking.HoldExpiresAt is not null)
            throw DomainException.Conflict("PAYMENT_PENDING", "La reserva todavía espera el pago.");
        booking.Status = BookingStatus.Confirmed;
        await payments.SaveAsync(token);
        return await DescribeAsync(booking, token);
    }

    public async Task<AgentBookingResponse> CancelAsync(Guid id, string phone, CancellationToken token)
    {
        var booking = await OwnedAsync(id, phone, token);
        if (booking.Status is not (BookingStatus.Pending or BookingStatus.Confirmed))
            throw DomainException.Conflict("INVALID_STATUS", "La reserva no se puede cancelar.");
        var business = await availability.BusinessAsync(token);
        var start = booking.Date.ToDateTime(TimeOnly.MinValue).AddHours(booking.StartHour);
        if (start - calendar.Now(business) < TimeSpan.FromHours(business.AgentCancellationHours))
            throw DomainException.Conflict("CANCELLATION_TOO_LATE", $"Solo se puede cancelar con {business.AgentCancellationHours} horas de anticipación.");
        booking.Status = BookingStatus.Cancelled;
        booking.HoldExpiresAt = null;
        await payments.SaveAsync(token);
        logger.LogInformation("Agent cancelled booking {BookingId}", booking.Id);
        return await DescribeAsync(booking, token);
    }

    public async Task<List<PendingConfirmationResponse>> PendingConfirmationsAsync(DateOnly date, CancellationToken token) =>
        [.. (await payments.PendingOnAsync(date, token)).Select(b => new PendingConfirmationResponse(
            b.Id, b.Customer!.FullName, b.Customer.Phone, b.Court!.Name, b.StartHour, b.EndHour))];

    private BookingPayment RequestPayment(Booking booking, int amount)
    {
        var payment = new BookingPayment
        {
            BookingId = booking.Id,
            Reference = $"BK-{Guid.CreateVersion7():N}",
            Amount = amount,
            Method = PaymentMethod.Qr
        };
        payments.Add(payment);
        jobs.Enqueue(PaymentSettlement.JobType, new VerifyPayment(payment.Id, true), PaymentSettlement.WatchEvery, PaymentSettlement.MaxAttempts);
        return payment;
    }

    private async Task<AgentPaymentResponse> ChargeAsync(FactusCredentials credentials, Booking booking, BookingPayment payment, CancellationToken token)
    {
        try
        {
            var collection = await factus.CreateAsync(credentials, payment.Reference, payment.Amount, Hold, token);
            return new AgentPaymentResponse(payment.Amount, payment.Status, collection.Qr, collection.BrebKey, booking.HoldExpiresAt);
        }
        catch (Exception exception) when (exception is DomainException or HttpRequestException or TaskCanceledException)
        {
            booking.Status = BookingStatus.Cancelled;
            payment.Status = PaymentStatus.Failed;
            await payments.SaveAsync(CancellationToken.None);
            logger.LogError(exception, "Charge for booking {BookingId} failed and its slot was released", booking.Id);
            throw new DomainException("PAYMENT_PROVIDER_ERROR", "No fue posible generar el cobro. Intenta de nuevo.", StatusCodes.Status502BadGateway);
        }
    }

    private async Task<Booking> OwnedAsync(Guid id, string phone, CancellationToken token)
    {
        var booking = await payments.BookingAsync(id, token);
        return booking?.Customer?.Phone == Phones.Normalize(phone) ? booking : throw BookingNotFound();
    }

    private async Task<Customer> CustomerAsync(string phone, string? name, CancellationToken token)
    {
        var normalized = Phones.Normalize(phone);
        var existing = await bookings.FindCustomerAsync(normalized, token);
        if (existing is not null)
            return existing;
        if (string.IsNullOrWhiteSpace(name))
            throw CustomerNotFound();
        var customer = new Customer { FullName = name.Trim(), Phone = normalized };
        bookings.Add(customer);
        return customer;
    }

    private async Task ReleaseAsync(IReadOnlyList<Booking> expired, CancellationToken token)
    {
        if (expired.Count == 0)
            return;
        foreach (var booking in expired)
            booking.Status = BookingStatus.Cancelled;
        await bookings.SaveAsync(token);
    }

    private async Task<Dictionary<Guid, int>> PercentagesAsync(CancellationToken token) =>
        (await policies.ListActiveAsync(token)).ToDictionary(p => p.Id, p => p.AdvancePercentage);

    private async Task<AgentBookingResponse> DescribeAsync(Booking booking, CancellationToken token)
    {
        var payment = await payments.LatestOfAsync(booking.Id, token);
        var summary = payment is null ? null : new AgentPaymentResponse(payment.Amount, payment.Status, null, null, booking.HoldExpiresAt);
        return Describe(booking, booking.Court!.Name, summary);
    }

    private AgentBookingResponse Describe(Booking booking, string courtName, AgentPaymentResponse? payment)
    {
        var status = booking.Status == BookingStatus.Pending && booking.HoldExpiresAt < clock.GetUtcNow()
            ? BookingStatus.Cancelled
            : booking.Status;
        return new AgentBookingResponse(booking.Id, booking.CourtId, courtName, booking.Date, booking.StartHour, booking.EndHour, status, booking.TotalPrice, payment);
    }

    private static DayPlan ForAgent(DayPlan plan) =>
        plan.Context is { } day && day.Date == plan.Today
            ? plan with { Context = day with { EarliestHour = day.EarliestHour + 1 } }
            : plan;

    private static int Quote(Court court, DayPlan plan, int startHour, int endHour)
    {
        if (endHour <= startHour)
            throw new DomainException("INVALID_RANGE", "La hora final debe ser mayor a la inicial.");
        var free = plan.Context is { } day ? SlotPlanner.FreeHours(court, day).ToDictionary(h => h.Hour, h => h.Price) : [];
        var hours = Enumerable.Range(startHour, endHour - startHour).ToList();
        return hours.All(free.ContainsKey)
            ? hours.Sum(hour => free[hour])
            : throw DomainException.Conflict("TIME_CONFLICT", "El horario no está disponible.");
    }

    private static int PercentageOf(Court court, Dictionary<Guid, int> percentages) =>
        court.PaymentPolicyId is { } id ? percentages.GetValueOrDefault(id) : 0;

    private static int Advance(int total, int percentage)
    {
        if (percentage == 0)
            return 0;
        var advance = (int)Math.Ceiling(total * (long)percentage / 100m);
        if (total < MinimumCharge || advance > MaximumCharge)
            throw DomainException.Conflict("AMOUNT_NOT_CHARGEABLE", "El valor no se puede cobrar por Factus Pay.");
        return Math.Max(advance, MinimumCharge);
    }

    private static DomainException CustomerNotFound() => DomainException.NotFound("CUSTOMER_NOT_FOUND", "El cliente no existe.");

    private static DomainException BookingNotFound() => DomainException.NotFound("BOOKING_NOT_FOUND", "La reserva no existe.");
}
