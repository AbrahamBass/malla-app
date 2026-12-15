using System.Text.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Infrastructure.Payments;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public interface IClassPaymentHooks
{
    Task<bool> AcceptPaymentAsync(Guid paymentId, CancellationToken token);
    Task PaymentAbandonedAsync(Guid paymentId, CancellationToken token);
}

public record ExpireEnrollment(Guid EnrollmentId);

public record EnrollmentOutcome(ClassEnrollment Enrollment, ClassSession Session, Instructor Instructor, string CourtName, BookingPayment? Payment, int SeatsLeft);

public class ClassService(
    IClassRepository classes,
    IBookingRepository bookings,
    IPaymentRepository payments,
    IPaymentPolicyRepository policies,
    IAvailabilityRepository availability,
    DayPlanner planner,
    BusinessCalendar calendar,
    PaymentGatewayService gateway,
    IFactusPayClient factus,
    IJobQueue jobs,
    FactusLimits limits,
    TimeProvider clock,
    ILogger<ClassService> logger) : IClassPaymentHooks
{
    public const string ExpireJobType = "class.expire";
    private const int ExpireAttempts = 4;

    public async Task<ClassDayResponse> AvailabilityAsync(Guid instructorId, DateOnly date, bool forAgent, CancellationToken token)
    {
        var instructor = await ActiveInstructorAsync(instructorId, token);
        var offers = await classes.OffersAsync(instructor.Id, true, token);
        var plan = Adjust(await planner.PlanAsync(date, token), forAgent);
        if (plan.Context is not { } day || offers.Count == 0)
            return new ClassDayResponse(instructor.Id, date, []);

        var hours = await InstructorHoursAsync(instructor, date, token);
        var sessions = (await classes.OpenSessionsOnAsync(date, instructor.Id, token)).ToDictionary(s => s.StartHour);
        var enrollments = await classes.EnrollmentsOfAsync(sessions.Values.Select(s => s.Id), token);
        var now = clock.GetUtcNow();
        var courts = MatchingCourts(plan, instructor);
        var slots = new List<ClassSlot>();
        foreach (var hour in hours.Where(h => h >= day.EarliestHour).OrderBy(h => h))
        {
            var slot = sessions.TryGetValue(hour, out var session)
                ? JoinSlot(hour, session, offers, enrollments.Count(e => e.SessionId == session.Id && e.IsActiveAt(now)))
                : FreshSlot(hour, offers, courts, day);
            if (slot is not null)
                slots.Add(slot);
        }

        return new ClassDayResponse(instructor.Id, date, slots);
    }

    public async Task<EnrollmentOutcome> EnrollAsync(ClassEnrollRequest request, bool collectAdvance, bool forAgent, CancellationToken token)
    {
        var instructor = await ActiveInstructorAsync(request.InstructorId, token);
        var offer = await classes.FindOfferAsync(request.OfferId, token);
        if (offer is null || offer.InstructorId != instructor.Id || !offer.IsActive)
            throw DomainException.NotFound("OFFER_NOT_FOUND", "La clase no existe.");

        await ReleaseExpiredAsync(request.Date, token);
        var plan = Adjust(await planner.PlanAsync(request.Date, token), forAgent);
        if (plan.Context is not { } day || !(await InstructorHoursAsync(instructor, request.Date, token)).Contains(request.StartHour)
            || request.StartHour < day.EarliestHour)
            throw DomainException.Conflict("TIME_CONFLICT", "El profe no atiende en ese horario.");

        var customer = await CustomerAsync(request.CustomerPhone, request.CustomerName, token);
        var now = clock.GetUtcNow();
        var session = await classes.SessionAtAsync(instructor.Id, request.Date, request.StartHour, token);
        string courtName;
        Court court;
        if (session is null)
        {
            court = MatchingCourts(plan, instructor).FirstOrDefault(c => SlotPlanner.FreeHours(c, day).Any(h => h.Hour == request.StartHour))
                ?? throw DomainException.Conflict("TIME_CONFLICT", "No hay cancha libre en ese horario.");
            session = NewSession(instructor, offer, court, customer, request);
            courtName = court.Name;
        }
        else
        {
            if (session.OfferId != offer.Id)
                throw DomainException.Conflict("CLASS_OFFER_MISMATCH", "A esa hora ya hay otra clase abierta.");
            var seats = await ActiveSeatsAsync(session, token);
            if (seats.Count >= session.Capacity)
                throw DomainException.Conflict("CLASS_FULL", "La clase ya está llena.");
            if (seats.Any(s => s.CustomerId == customer.Id))
                throw DomainException.Conflict("ALREADY_ENROLLED", "Ya estás inscrito en esta clase.");
            court = plan.Courts.First(c => c.Id == session.CourtId);
            courtName = court.Name;
        }

        var advance = collectAdvance ? ClassRules.Advance(offer.Price, await PercentageAsync(court, token), limits.MinimumCharge, limits.MaximumCharge) : 0;
        var credentials = advance > 0 ? await gateway.CredentialsAsync(token) : null;
        var enrollment = new ClassEnrollment
        {
            SessionId = session.Id,
            CustomerId = customer.Id,
            SeatPrice = offer.Price,
            Status = advance > 0 ? EnrollmentStatus.Held : EnrollmentStatus.Confirmed,
            HoldExpiresAt = advance > 0 ? now.Add(ClassRules.SeatHold) : null
        };
        BookingPayment? payment = null;
        if (advance > 0)
        {
            payment = new BookingPayment
            {
                BookingId = session.BookingId,
                CustomerId = customer.Id,
                Reference = $"BK-{Guid.CreateVersion7():N}",
                Amount = advance,
                Method = PaymentMethod.Qr
            };
            enrollment.PaymentId = payment.Id;
            payments.Add(payment);
            jobs.Enqueue(PaymentSettlement.JobType, new VerifyPayment(payment.Id, true), PaymentSettlement.WatchEvery, PaymentSettlement.MaxAttempts);
            jobs.Enqueue(ExpireJobType, new ExpireEnrollment(enrollment.Id), ClassRules.SeatHold + ClassRules.ExpiryGrace, ExpireAttempts);
        }

        classes.Add(enrollment);
        await classes.SaveAsync(token);
        logger.LogInformation("Class enrollment {EnrollmentId} created on session {SessionId}", enrollment.Id, session.Id);
        if (payment is not null)
            await ChargeAsync(credentials!, enrollment, session, payment, token);
        var seatsLeft = session.Capacity - (await ActiveSeatsAsync(session, token)).Count;
        return new EnrollmentOutcome(enrollment, session, instructor, courtName, payment, seatsLeft);
    }

    public async Task<ClassEnrollment> CancelEnrollmentAsync(Guid id, string? phone, bool enforceNotice, CancellationToken token)
    {
        var enrollment = await classes.FindEnrollmentAsync(id, token) ?? throw EnrollmentNotFound();
        var customer = await bookings.FindCustomerByIdAsync(enrollment.CustomerId, token);
        if (phone is not null && customer?.Phone != Phones.Normalize(phone))
            throw EnrollmentNotFound();
        if (enrollment.Status == EnrollmentStatus.Cancelled)
            throw DomainException.Conflict("INVALID_STATUS", "La inscripción ya está cancelada.");
        var session = await classes.FindSessionAsync(enrollment.SessionId, token) ?? throw EnrollmentNotFound();
        if (enforceNotice)
            await EnsureNoticeAsync(session, token);
        enrollment.Status = EnrollmentStatus.Cancelled;
        enrollment.HoldExpiresAt = null;
        await ReleaseSessionIfEmptyAsync(session, token);
        await classes.SaveAsync(token);
        logger.LogInformation("Class enrollment {EnrollmentId} cancelled", enrollment.Id);
        return enrollment;
    }

    public async Task CancelSessionAsync(Guid sessionId, CancellationToken token)
    {
        var session = await classes.FindSessionAsync(sessionId, token)
            ?? throw DomainException.NotFound("SESSION_NOT_FOUND", "La clase no existe.");
        if (session.Status == ClassSessionStatus.Cancelled)
            throw DomainException.Conflict("INVALID_STATUS", "La clase ya está cancelada.");
        foreach (var enrollment in (await classes.EnrollmentsOfAsync([session.Id], token)).Where(e => e.Status != EnrollmentStatus.Cancelled))
        {
            enrollment.Status = EnrollmentStatus.Cancelled;
            enrollment.HoldExpiresAt = null;
        }

        await CancelSessionAndHolderAsync(session, token);
        await classes.SaveAsync(token);
        logger.LogInformation("Class session {SessionId} cancelled", session.Id);
    }

    public async Task<List<ClassEnrollment>> UpcomingOfAsync(string phone, CancellationToken token)
    {
        var customer = await bookings.FindCustomerAsync(Phones.Normalize(phone), token);
        if (customer is null)
            return [];
        var today = calendar.Today(await availability.BusinessAsync(token));
        return await classes.UpcomingOfCustomerAsync(customer.Id, today, token);
    }

    public async Task ExpireAsync(ExpireEnrollment request, CancellationToken token)
    {
        var enrollment = await classes.FindEnrollmentAsync(request.EnrollmentId, token);
        if (enrollment is not { Status: EnrollmentStatus.Held } || enrollment.HoldExpiresAt > clock.GetUtcNow())
            return;
        enrollment.Status = EnrollmentStatus.Cancelled;
        var session = await classes.FindSessionAsync(enrollment.SessionId, token);
        if (session is not null)
            await ReleaseSessionIfEmptyAsync(session, token);
        await classes.SaveAsync(token);
    }

    public async Task<bool> AcceptPaymentAsync(Guid paymentId, CancellationToken token)
    {
        var enrollment = await classes.EnrollmentOfPaymentAsync(paymentId, token);
        if (enrollment is null)
            return true;
        var session = await classes.FindSessionAsync(enrollment.SessionId, token);
        if (enrollment.Status == EnrollmentStatus.Cancelled || session?.Status != ClassSessionStatus.Open)
            return false;
        enrollment.Status = EnrollmentStatus.Confirmed;
        enrollment.HoldExpiresAt = null;
        return true;
    }

    public async Task PaymentAbandonedAsync(Guid paymentId, CancellationToken token)
    {
        var enrollment = await classes.EnrollmentOfPaymentAsync(paymentId, token);
        if (enrollment is not { Status: EnrollmentStatus.Held })
            return;
        enrollment.Status = EnrollmentStatus.Cancelled;
        enrollment.HoldExpiresAt = null;
        var session = await classes.FindSessionAsync(enrollment.SessionId, token);
        if (session is not null)
            await ReleaseSessionIfEmptyAsync(session, token);
    }

    public async Task<List<ClassEnrollment>> ActiveSeatsAsync(ClassSession session, CancellationToken token)
    {
        var now = clock.GetUtcNow();
        return (await classes.EnrollmentsOfAsync([session.Id], token)).Where(e => e.IsActiveAt(now)).ToList();
    }

    private async Task ReleaseExpiredAsync(DateOnly date, CancellationToken token)
    {
        var now = clock.GetUtcNow();
        var expired = await classes.HeldExpiredAsync(date, now, token);
        foreach (var enrollment in expired)
            enrollment.Status = EnrollmentStatus.Cancelled;
        foreach (var sessionId in expired.Select(e => e.SessionId).Distinct())
            if (await classes.FindSessionAsync(sessionId, token) is { } session)
                await ReleaseSessionIfEmptyAsync(session, token);
        var plan = await planner.PlanAsync(date, token);
        foreach (var booking in plan.Expired)
            booking.Status = BookingStatus.Cancelled;
        if (expired.Count > 0 || plan.Expired.Count > 0)
            await classes.SaveAsync(token);
    }

    private async Task ReleaseSessionIfEmptyAsync(ClassSession session, CancellationToken token)
    {
        var now = clock.GetUtcNow();
        var seats = (await classes.EnrollmentsOfAsync([session.Id], token)).Where(e => e.IsActiveAt(now) && e.Status != EnrollmentStatus.Cancelled).ToList();
        if (seats.Count == 0)
        {
            await CancelSessionAndHolderAsync(session, token);
            return;
        }

        var holder = await bookings.FindAsync(session.BookingId, token);
        if (holder is not null && seats.All(s => s.CustomerId != holder.CustomerId))
            holder.CustomerId = seats[0].CustomerId;
    }

    private async Task CancelSessionAndHolderAsync(ClassSession session, CancellationToken token)
    {
        session.Status = ClassSessionStatus.Cancelled;
        if (await bookings.FindAsync(session.BookingId, token) is { } holder)
        {
            holder.Status = BookingStatus.Cancelled;
            holder.HoldExpiresAt = null;
        }
    }

    private ClassSession NewSession(Instructor instructor, ClassOffer offer, Court court, Customer customer, ClassEnrollRequest request)
    {
        var capacity = ClassRules.CapacityFor(offer.Kind, offer.Capacity);
        var holder = new Booking
        {
            CourtId = court.Id,
            CustomerId = customer.Id,
            Date = request.Date,
            StartHour = request.StartHour,
            EndHour = request.StartHour + 1,
            Status = BookingStatus.Confirmed,
            Source = BookingSource.Class,
            TotalPrice = offer.Price * capacity
        };
        bookings.Add(holder);
        var session = new ClassSession
        {
            InstructorId = instructor.Id,
            OfferId = offer.Id,
            CourtId = court.Id,
            BookingId = holder.Id,
            Date = request.Date,
            StartHour = request.StartHour,
            EndHour = request.StartHour + 1,
            Kind = offer.Kind,
            Capacity = capacity
        };
        classes.Add(session);
        return session;
    }

    private async Task ChargeAsync(FactusCredentials credentials, ClassEnrollment enrollment, ClassSession session, BookingPayment payment, CancellationToken token)
    {
        try
        {
            var collection = await factus.CreateAsync(credentials, payment.Reference, payment.Amount, ClassRules.SeatHold, token);
            payment.Qr = collection.Qr;
            payment.BrebKey = collection.BrebKey;
            await classes.SaveAsync(token);
        }
        catch (Exception exception) when (!token.IsCancellationRequested)
        {
            payment.Status = PaymentStatus.Failed;
            enrollment.Status = EnrollmentStatus.Cancelled;
            enrollment.HoldExpiresAt = null;
            await ReleaseSessionIfEmptyAsync(session, CancellationToken.None);
            await classes.SaveAsync(CancellationToken.None);
            logger.LogError(exception, "Charge for class enrollment {EnrollmentId} failed and its seat was released", enrollment.Id);
            throw new DomainException("PAYMENT_PROVIDER_ERROR", "No fue posible generar el cobro. Intenta de nuevo.", StatusCodes.Status502BadGateway);
        }
    }

    private async Task EnsureNoticeAsync(ClassSession session, CancellationToken token)
    {
        var business = await availability.BusinessAsync(token);
        var start = session.Date.ToDateTime(TimeOnly.MinValue).AddHours(session.StartHour);
        if (start - calendar.Now(business) < TimeSpan.FromHours(business.AgentCancellationHours))
            throw DomainException.Conflict("CANCELLATION_TOO_LATE", $"Solo se puede cancelar con {business.AgentCancellationHours} horas de anticipación.");
    }

    private async Task<HashSet<int>> InstructorHoursAsync(Instructor instructor, DateOnly date, CancellationToken token)
    {
        if ((await classes.DaysOffAsync(instructor.Id, token)).Any(d => d.Date == date))
            return [];
        return (await classes.WindowsAsync(instructor.Id, token)).Where(w => w.Weekday == date.DayOfWeek)
            .SelectMany(w => Enumerable.Range(w.StartHour, w.EndHour - w.StartHour)).ToHashSet();
    }

    private static ClassSlot? JoinSlot(int hour, ClassSession session, IReadOnlyList<ClassOffer> offers, int taken)
    {
        if (taken == 0)
            return new ClassSlot(hour, [.. offers.Select(o => new ClassSlotOffer(o.Id, o.Kind, o.Price, ClassRules.CapacityFor(o.Kind, o.Capacity)))]);
        var offer = offers.FirstOrDefault(o => o.Id == session.OfferId);
        var left = session.Capacity - taken;
        return offer is null || left <= 0 ? null : new ClassSlot(hour, [new ClassSlotOffer(offer.Id, offer.Kind, offer.Price, left)]);
    }

    private static ClassSlot? FreshSlot(int hour, IReadOnlyList<ClassOffer> offers, IEnumerable<Court> courts, DayContext day) =>
        courts.Any(c => SlotPlanner.FreeHours(c, day).Any(h => h.Hour == hour))
            ? new ClassSlot(hour, [.. offers.Select(o => new ClassSlotOffer(o.Id, o.Kind, o.Price, ClassRules.CapacityFor(o.Kind, o.Capacity)))])
            : null;

    private static List<Court> MatchingCourts(DayPlan plan, Instructor instructor) =>
        [.. plan.Courts.Where(c => TextNormalizer.Normalize(c.Category) == TextNormalizer.Normalize(instructor.Category)).OrderBy(c => c.Name)];

    private static DayPlan Adjust(DayPlan plan, bool forAgent) =>
        forAgent && plan.Context is { } day && day.Date == plan.Today
            ? plan with { Context = day with { EarliestHour = day.EarliestHour + 1 } }
            : plan;

    private async Task<int> PercentageAsync(Court court, CancellationToken token) =>
        court.PaymentPolicyId is { } id
            ? (await policies.ListActiveAsync(token)).FirstOrDefault(p => p.Id == id)?.AdvancePercentage ?? 0
            : 0;

    private async Task<Instructor> ActiveInstructorAsync(Guid id, CancellationToken token)
    {
        var instructor = await classes.FindInstructorAsync(id, token);
        return instructor is { IsActive: true } ? instructor : throw DomainException.NotFound("INSTRUCTOR_NOT_FOUND", "El profe no existe.");
    }

    private async Task<Customer> CustomerAsync(string phone, string? name, CancellationToken token)
    {
        var normalized = Phones.Normalize(phone);
        var existing = await bookings.FindCustomerAsync(normalized, token);
        if (existing is not null)
            return existing;
        if (string.IsNullOrWhiteSpace(name))
            throw DomainException.NotFound("CUSTOMER_NOT_FOUND", "El cliente no existe.");
        var customer = new Customer { FullName = name.Trim(), Phone = normalized };
        bookings.Add(customer);
        return customer;
    }

    private static DomainException EnrollmentNotFound() => DomainException.NotFound("ENROLLMENT_NOT_FOUND", "La inscripción no existe.");
}

public class ExpireEnrollmentJob(ClassService classes) : IJobHandler
{
    public string Type => ClassService.ExpireJobType;

    public Task HandleAsync(string payload, CancellationToken token) =>
        classes.ExpireAsync(JsonSerializer.Deserialize<ExpireEnrollment>(payload)!, token);
}
