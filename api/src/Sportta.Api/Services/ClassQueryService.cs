using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class ClassQueryService(
    IClassRepository classes,
    IBookingRepository bookings,
    IPaymentRepository payments,
    ICourtRepository courts,
    ImageService images,
    ClassService classService,
    TimeProvider clock)
{
    private const int MaxRangeDays = 31;

    public async Task<List<ClassSessionResponse>> SessionsAsync(DateOnly from, DateOnly to, CancellationToken token)
    {
        if (to < from || to.DayNumber - from.DayNumber > MaxRangeDays)
            throw new DomainException("INVALID_RANGE", $"El rango máximo es de {MaxRangeDays} días.");
        var sessions = await classes.SessionsBetweenAsync(from, to, token);
        var enrollments = await classes.EnrollmentsOfAsync(sessions.Select(s => s.Id), token);
        var instructors = (await classes.InstructorsAsync(false, token)).ToDictionary(i => i.Id, i => i.Name);
        var courtNames = (await courts.ListActiveAsync(token)).ToDictionary(c => c.Id, c => c.Name);
        var now = clock.GetUtcNow();
        var result = new List<ClassSessionResponse>();
        foreach (var session in sessions)
        {
            var paid = (await payments.PaymentsOfAsync(session.BookingId, token)).ToDictionary(p => p.Id);
            var seats = new List<ClassSeatResponse>();
            foreach (var enrollment in enrollments.Where(e => e.SessionId == session.Id && (e.Status != EnrollmentStatus.Held || e.IsActiveAt(now))))
            {
                var customer = await bookings.FindCustomerByIdAsync(enrollment.CustomerId, token);
                var payment = enrollment.PaymentId is { } id && paid.TryGetValue(id, out var found) && found.Status == PaymentStatus.Paid ? found.Amount : 0;
                seats.Add(new ClassSeatResponse(enrollment.Id, customer?.FullName ?? "", customer?.Phone ?? "", enrollment.Status, enrollment.SeatPrice, payment));
            }

            result.Add(new ClassSessionResponse(
                session.Id, session.InstructorId, instructors.GetValueOrDefault(session.InstructorId, ""), session.CourtId,
                courtNames.GetValueOrDefault(session.CourtId, ""), session.BookingId, session.Date, session.StartHour, session.EndHour,
                session.Kind, session.Capacity, session.Status, seats));
        }

        return result;
    }

    public async Task<List<AgentInstructorResponse>> AgentInstructorsAsync(CancellationToken token)
    {
        var offers = await classes.AllOffersAsync(token);
        var windows = await classes.AllWindowsAsync(token);
        var photos = await classes.InstructorPhotosAsync(token);
        var result = new List<AgentInstructorResponse>();
        foreach (var instructor in await classes.InstructorsAsync(true, token))
        {
            var mine = offers.Where(o => o.InstructorId == instructor.Id && o.IsActive).ToList();
            var photo = photos.FirstOrDefault(p => p.OwnerId == instructor.Id);
            if (photo is null || mine.Count == 0 || windows.All(w => w.InstructorId != instructor.Id))
                continue;
            result.Add(new AgentInstructorResponse(
                instructor.Id, instructor.Name, instructor.Bio, instructor.Category, images.Describe(photo).Url800,
                [.. mine.OrderBy(o => o.Kind).ThenBy(o => o.Price).Select(o => new AgentOfferResponse(o.Id, o.Kind, o.Price, ClassRules.CapacityFor(o.Kind, o.Capacity)))]));
        }

        return result;
    }

    public async Task<ClassEnrollmentResponse> DescribeAsync(EnrollmentOutcome outcome, CancellationToken token)
    {
        var payment = outcome.Payment is null
            ? null
            : new ClassPaymentResponse(outcome.Payment.Amount, outcome.Payment.Status, outcome.Payment.Qr, outcome.Payment.BrebKey, outcome.Enrollment.HoldExpiresAt);
        return new ClassEnrollmentResponse(
            outcome.Enrollment.Id, outcome.Session.Id, outcome.Instructor.Id, outcome.Instructor.Name, outcome.Session.CourtId, outcome.CourtName,
            outcome.Session.Date, outcome.Session.StartHour, outcome.Session.EndHour, outcome.Session.Kind, outcome.Session.Capacity,
            outcome.SeatsLeft, outcome.Enrollment.SeatPrice, outcome.Enrollment.Status, payment);
    }

    public async Task<AgentClassBookingResponse> AgentDescribeAsync(EnrollmentOutcome outcome, CancellationToken token)
    {
        var response = await DescribeAsync(outcome, token);
        return new AgentClassBookingResponse(
            response.Id, response.InstructorName, response.CourtName, response.Date, response.StartHour, response.EndHour,
            response.Kind, response.SeatPrice, response.SeatsLeft, response.Status, response.Payment);
    }

    public async Task<List<AgentClassBookingResponse>> LookupAsync(string phone, CancellationToken token)
    {
        var result = new List<AgentClassBookingResponse>();
        foreach (var enrollment in await classService.UpcomingOfAsync(phone, token))
        {
            var session = await classes.FindSessionAsync(enrollment.SessionId, token);
            var instructor = session is null ? null : await classes.FindInstructorAsync(session.InstructorId, token);
            if (session is null || instructor is null)
                continue;
            var court = (await courts.ListActiveAsync(token)).FirstOrDefault(c => c.Id == session.CourtId);
            var left = session.Capacity - (await classService.ActiveSeatsAsync(session, token)).Count;
            result.Add(new AgentClassBookingResponse(
                enrollment.Id, instructor.Name, court?.Name ?? "", session.Date, session.StartHour, session.EndHour, session.Kind,
                enrollment.SeatPrice, left, enrollment.Status, null));
        }

        return result;
    }
}
