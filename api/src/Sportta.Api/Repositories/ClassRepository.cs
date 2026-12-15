using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface IClassRepository
{
    Task<List<Instructor>> InstructorsAsync(bool activeOnly, CancellationToken token);
    Task<Instructor?> FindInstructorAsync(Guid id, CancellationToken token);
    Task<List<InstructorAvailability>> WindowsAsync(Guid instructorId, CancellationToken token);
    Task<List<InstructorAvailability>> AllWindowsAsync(CancellationToken token);
    Task<List<InstructorDayOff>> DaysOffAsync(Guid instructorId, CancellationToken token);
    Task<List<ClassOffer>> OffersAsync(Guid instructorId, bool activeOnly, CancellationToken token);
    Task<List<ClassOffer>> AllOffersAsync(CancellationToken token);
    Task<ClassOffer?> FindOfferAsync(Guid id, CancellationToken token);
    Task<ClassSession?> SessionAtAsync(Guid instructorId, DateOnly date, int hour, CancellationToken token);
    Task<ClassSession?> FindSessionAsync(Guid id, CancellationToken token);
    Task<List<ClassSession>> SessionsBetweenAsync(DateOnly from, DateOnly to, CancellationToken token);
    Task<List<ClassSession>> OpenSessionsOnAsync(DateOnly date, Guid? instructorId, CancellationToken token);
    Task<List<ClassEnrollment>> EnrollmentsOfAsync(IEnumerable<Guid> sessionIds, CancellationToken token);
    Task<ClassEnrollment?> FindEnrollmentAsync(Guid id, CancellationToken token);
    Task<ClassEnrollment?> EnrollmentOfPaymentAsync(Guid paymentId, CancellationToken token);
    Task<List<ClassEnrollment>> HeldExpiredAsync(DateOnly date, DateTimeOffset now, CancellationToken token);
    Task<List<ClassEnrollment>> UpcomingOfCustomerAsync(Guid customerId, DateOnly from, CancellationToken token);
    Task<List<StoredImage>> InstructorPhotosAsync(CancellationToken token);
    void Add(Instructor instructor);
    void Add(InstructorAvailability window);
    void Add(InstructorDayOff dayOff);
    void Add(ClassOffer offer);
    void Add(ClassSession session);
    void Add(ClassEnrollment enrollment);
    void Remove(InstructorAvailability window);
    void Remove(InstructorDayOff dayOff);
    Task SaveAsync(CancellationToken token);
}

public class ClassRepository(AppDbContext db) : IClassRepository
{
    public Task<List<Instructor>> InstructorsAsync(bool activeOnly, CancellationToken token) =>
        db.Instructors.Where(i => !activeOnly || i.IsActive).OrderBy(i => i.Name).ToListAsync(token);

    public Task<Instructor?> FindInstructorAsync(Guid id, CancellationToken token) =>
        db.Instructors.FirstOrDefaultAsync(i => i.Id == id, token);

    public Task<List<InstructorAvailability>> WindowsAsync(Guid instructorId, CancellationToken token) =>
        db.InstructorAvailabilities.Where(w => w.InstructorId == instructorId).OrderBy(w => w.Weekday).ThenBy(w => w.StartHour).ToListAsync(token);

    public Task<List<InstructorAvailability>> AllWindowsAsync(CancellationToken token) =>
        db.InstructorAvailabilities.AsNoTracking().ToListAsync(token);

    public Task<List<InstructorDayOff>> DaysOffAsync(Guid instructorId, CancellationToken token) =>
        db.InstructorDaysOff.Where(d => d.InstructorId == instructorId).OrderBy(d => d.Date).ToListAsync(token);

    public Task<List<ClassOffer>> OffersAsync(Guid instructorId, bool activeOnly, CancellationToken token) =>
        db.ClassOffers.Where(o => o.InstructorId == instructorId && (!activeOnly || o.IsActive)).OrderBy(o => o.Kind).ThenBy(o => o.Price).ToListAsync(token);

    public Task<List<ClassOffer>> AllOffersAsync(CancellationToken token) => db.ClassOffers.AsNoTracking().ToListAsync(token);

    public Task<ClassOffer?> FindOfferAsync(Guid id, CancellationToken token) => db.ClassOffers.FirstOrDefaultAsync(o => o.Id == id, token);

    public Task<ClassSession?> SessionAtAsync(Guid instructorId, DateOnly date, int hour, CancellationToken token) =>
        db.ClassSessions.FirstOrDefaultAsync(
            s => s.InstructorId == instructorId && s.Date == date && s.StartHour == hour && s.Status == ClassSessionStatus.Open, token);

    public Task<ClassSession?> FindSessionAsync(Guid id, CancellationToken token) => db.ClassSessions.FirstOrDefaultAsync(s => s.Id == id, token);

    public Task<List<ClassSession>> SessionsBetweenAsync(DateOnly from, DateOnly to, CancellationToken token) =>
        db.ClassSessions.Where(s => s.Date >= from && s.Date <= to).OrderBy(s => s.Date).ThenBy(s => s.StartHour).ToListAsync(token);

    public Task<List<ClassSession>> OpenSessionsOnAsync(DateOnly date, Guid? instructorId, CancellationToken token) =>
        db.ClassSessions.Where(s => s.Date == date && s.Status == ClassSessionStatus.Open && (instructorId == null || s.InstructorId == instructorId))
            .ToListAsync(token);

    public Task<List<ClassEnrollment>> EnrollmentsOfAsync(IEnumerable<Guid> sessionIds, CancellationToken token)
    {
        var ids = sessionIds.ToList();
        return db.ClassEnrollments.Where(e => ids.Contains(e.SessionId)).OrderBy(e => e.CreatedAt).ToListAsync(token);
    }

    public Task<ClassEnrollment?> FindEnrollmentAsync(Guid id, CancellationToken token) =>
        db.ClassEnrollments.FirstOrDefaultAsync(e => e.Id == id, token);

    public Task<ClassEnrollment?> EnrollmentOfPaymentAsync(Guid paymentId, CancellationToken token) =>
        db.ClassEnrollments.FirstOrDefaultAsync(e => e.PaymentId == paymentId, token);

    public async Task<List<ClassEnrollment>> HeldExpiredAsync(DateOnly date, DateTimeOffset now, CancellationToken token)
    {
        var sessions = await db.ClassSessions.Where(s => s.Date == date && s.Status == ClassSessionStatus.Open).Select(s => s.Id).ToListAsync(token);
        return await db.ClassEnrollments
            .Where(e => sessions.Contains(e.SessionId) && e.Status == EnrollmentStatus.Held && e.HoldExpiresAt <= now).ToListAsync(token);
    }

    public async Task<List<ClassEnrollment>> UpcomingOfCustomerAsync(Guid customerId, DateOnly from, CancellationToken token)
    {
        var sessions = await db.ClassSessions.Where(s => s.Date >= from && s.Status == ClassSessionStatus.Open).Select(s => s.Id).ToListAsync(token);
        return await db.ClassEnrollments
            .Where(e => e.CustomerId == customerId && sessions.Contains(e.SessionId) && e.Status != EnrollmentStatus.Cancelled)
            .OrderBy(e => e.CreatedAt).Take(20).ToListAsync(token);
    }

    public Task<List<StoredImage>> InstructorPhotosAsync(CancellationToken token) =>
        db.StoredImages.AsNoTracking().Where(i => i.Owner == ImageOwner.Instructor).OrderBy(i => i.Position).ToListAsync(token);

    public void Add(Instructor instructor) => db.Instructors.Add(instructor);

    public void Add(InstructorAvailability window) => db.InstructorAvailabilities.Add(window);

    public void Add(InstructorDayOff dayOff) => db.InstructorDaysOff.Add(dayOff);

    public void Add(ClassOffer offer) => db.ClassOffers.Add(offer);

    public void Add(ClassSession session) => db.ClassSessions.Add(session);

    public void Add(ClassEnrollment enrollment) => db.ClassEnrollments.Add(enrollment);

    public void Remove(InstructorAvailability window) => db.InstructorAvailabilities.Remove(window);

    public void Remove(InstructorDayOff dayOff) => db.InstructorDaysOff.Remove(dayOff);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}
