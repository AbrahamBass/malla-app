using System.Text.RegularExpressions;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public record DayPlan(DateOnly Today, IReadOnlyList<Court> Courts, DayContext? Context, IReadOnlyList<Booking> Expired);

public class DayPlanner(
    IBookingRepository bookings,
    ICourtRepository courts,
    IAvailabilityRepository availability,
    BusinessCalendar calendar,
    TimeProvider clock)
{
    public async Task<DayPlan> PlanAsync(DateOnly date, CancellationToken token)
    {
        var business = await availability.BusinessAsync(token);
        var now = calendar.Now(business);
        var today = DateOnly.FromDateTime(now);
        var active = await courts.ListActiveAsync(token);
        if (date < today || date > today.AddDays(business.MaxDaysAhead))
            return new DayPlan(today, active, null, []);

        var week = await availability.WeekAsync(token);
        var schedule = week.FirstOrDefault(d => d.Weekday == date.DayOfWeek) ?? Weeks.Default(date.DayOfWeek);
        var blocking = await bookings.BlockingOnAsync(date, token);
        var expired = blocking.Where(IsExpiredHold).ToList();
        var context = new DayContext(
            date,
            schedule,
            await bookings.ExceptionsOnAsync(date, token),
            [.. blocking.Except(expired)],
            await bookings.RatesOnAsync(date, token),
            date == today ? now.Hour : 0);
        return new DayPlan(today, active, context, expired);
    }

    private bool IsExpiredHold(Booking booking) =>
        booking.Status == BookingStatus.Pending && booking.HoldExpiresAt < clock.GetUtcNow();
}

public class BookingService(
    IBookingRepository bookings,
    DayPlanner planner,
    IAvailabilityRepository availability,
    BusinessCalendar calendar,
    TimeProvider clock,
    ILogger<BookingService> logger)
{
    private const int MaxRangeDays = 62;

    private static readonly Dictionary<BookingStatus, BookingStatus[]> Transitions = new()
    {
        [BookingStatus.Pending] = [BookingStatus.Confirmed, BookingStatus.Cancelled],
        [BookingStatus.Confirmed] = [BookingStatus.Completed, BookingStatus.Cancelled, BookingStatus.NoShow]
    };

    public Task<List<BookingResponse>> ListAsync(DateOnly from, DateOnly to, CancellationToken token)
    {
        if (to < from || to.DayNumber - from.DayNumber > MaxRangeDays)
            throw new DomainException("INVALID_DATE_RANGE", $"El rango debe ser de máximo {MaxRangeDays} días.");
        return bookings.ListAsync(from, to, clock.GetUtcNow(), token);
    }

    public async Task<List<CourtHoursResponse>> FreeHoursAsync(DateOnly date, CancellationToken token)
    {
        var plan = await planner.PlanAsync(date, token);
        return [.. plan.Courts.Select(court => new CourtHoursResponse(
            court.Id, court.Name, plan.Context is { } day ? SlotPlanner.FreeHours(court, day) : []))];
    }

    public async Task<BookingResponse> CreateAsync(BookingRequest request, CancellationToken token)
    {
        var phone = Phones.Normalize(request.CustomerPhone);
        var plan = await planner.PlanAsync(request.Date, token);
        var court = plan.Courts.FirstOrDefault(c => c.Id == request.CourtId)
            ?? throw DomainException.NotFound("COURT_NOT_FOUND", "La cancha no existe.");
        var total = QuoteOrReject(court, plan, request);
        await ReleaseAsync(plan.Expired, token);

        var customer = await CustomerAsync(request.CustomerName, phone, token);
        var booking = new Booking
        {
            CourtId = court.Id,
            CustomerId = customer.Id,
            Date = request.Date,
            StartHour = request.StartHour,
            EndHour = request.EndHour,
            Status = BookingStatus.Confirmed,
            Source = BookingSource.Staff,
            TotalPrice = total
        };
        bookings.Add(booking);
        if (request.Payment is { } payment)
            RecordPayment(booking, court, payment, plan.Today);
        await bookings.SaveAsync(token);
        logger.LogInformation("Booking {BookingId} created on court {CourtId}", booking.Id, court.Id);
        return Describe(booking, customer);
    }

    public async Task ChangeStatusAsync(Guid id, BookingStatus status, CancellationToken token)
    {
        var booking = await bookings.FindAsync(id, token)
            ?? throw DomainException.NotFound("BOOKING_NOT_FOUND", "La reserva no existe.");
        if (booking.Source == BookingSource.Class)
            throw DomainException.Conflict("CLASS_BOOKING", "Esta reserva es una clase: gestiónala desde Clases.");
        if (!Transitions.GetValueOrDefault(booking.Status, []).Contains(status))
            throw DomainException.Conflict("INVALID_STATUS", "La reserva no permite ese cambio de estado.");
        if (status is BookingStatus.Completed or BookingStatus.NoShow)
            await EnsureStartedAsync(booking, token);
        if (status == BookingStatus.Completed)
            await EnsurePaidAsync(booking, token);
        booking.Status = status;
        booking.HoldExpiresAt = null;
        await bookings.SaveAsync(token);
        logger.LogInformation("Booking {BookingId} changed to {Status}", booking.Id, status);
    }

    private async Task EnsureStartedAsync(Booking booking, CancellationToken token)
    {
        var now = calendar.Now(await availability.BusinessAsync(token));
        if (now < booking.Date.ToDateTime(TimeOnly.MinValue).AddHours(booking.StartHour))
            throw DomainException.Conflict("BOOKING_NOT_STARTED", "La reserva todavía no ha empezado.");
    }

    private async Task EnsurePaidAsync(Booking booking, CancellationToken token)
    {
        var pending = booking.TotalPrice - await bookings.PaidAmountAsync(booking.Id, token);
        if (pending > 0)
            throw DomainException.Conflict("BOOKING_NOT_PAID", $"Faltan ${pending:N0} por pagar para finalizar la reserva.");
    }

    private static int QuoteOrReject(Court court, DayPlan plan, BookingRequest request)
    {
        if (request.EndHour <= request.StartHour)
            throw new DomainException("INVALID_RANGE", "La hora final debe ser mayor a la inicial.");
        var free = plan.Context is { } day ? SlotPlanner.FreeHours(court, day).ToDictionary(h => h.Hour, h => h.Price) : [];
        var hours = Enumerable.Range(request.StartHour, request.EndHour - request.StartHour).ToList();
        if (!hours.All(free.ContainsKey))
            throw DomainException.Conflict("TIME_CONFLICT", "El horario no está disponible.");
        var total = hours.Sum(hour => free[hour]);
        if (request.Payment?.Amount > total)
            throw new DomainException("PAYMENT_TOO_HIGH", "El pago supera el total de la reserva.");
        return total;
    }

    private async Task ReleaseAsync(IReadOnlyList<Booking> expired, CancellationToken token)
    {
        if (expired.Count == 0)
            return;
        foreach (var booking in expired)
            booking.Status = BookingStatus.Cancelled;
        await bookings.SaveAsync(token);
    }

    private async Task<Customer> CustomerAsync(string name, string phone, CancellationToken token)
    {
        var existing = await bookings.FindCustomerAsync(phone, token);
        if (existing is not null)
            return existing;
        var customer = new Customer { FullName = name.Trim(), Phone = phone };
        bookings.Add(customer);
        return customer;
    }

    private void RecordPayment(Booking booking, Court court, ManualPaymentDto manual, DateOnly today)
    {
        var payment = new BookingPayment
        {
            BookingId = booking.Id,
            Reference = $"MANUAL-{Guid.CreateVersion7():N}",
            Amount = manual.Amount,
            Method = manual.Method,
            Status = PaymentStatus.Paid,
            PaidAt = clock.GetUtcNow()
        };
        var concept = $"Reserva {court.Name}";
        bookings.Add(payment, new CashMovement
        {
            Date = today,
            Concept = concept.Length <= 80 ? concept : concept[..80],
            Type = MovementType.Income,
            Category = MovementCategory.Booking,
            Method = manual.Method,
            Amount = manual.Amount,
            Source = MovementSource.Booking,
            BookingPaymentId = payment.Id
        });
    }

    private static BookingResponse Describe(Booking booking, Customer customer) =>
        new(booking.Id, booking.CourtId, booking.Date, booking.StartHour, booking.EndHour, booking.Status, booking.TotalPrice, customer.FullName);
}

public static partial class Phones
{
    public static string Normalize(string phone)
    {
        var digits = Separators().Replace(phone, "");
        return Number().IsMatch(digits)
            ? digits
            : throw new DomainException("INVALID_PHONE", "El teléfono no es válido.");
    }

    [GeneratedRegex(@"[\s\-()]")]
    private static partial Regex Separators();

    [GeneratedRegex(@"^\+?\d{7,15}$")]
    private static partial Regex Number();
}
