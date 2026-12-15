using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface IPaymentRepository
{
    Task<PaymentGatewayConfig?> GatewayAsync(CancellationToken token);
    Task<BookingPayment?> FindAsync(Guid id, CancellationToken token);
    Task<BookingPayment?> FindByReferenceAsync(string reference, CancellationToken token);
    Task<BookingPayment?> LatestOfAsync(Guid bookingId, CancellationToken token);
    Task<Booking?> BookingAsync(Guid id, CancellationToken token);
    Task<List<BookingPayment>> PaymentsOfAsync(Guid bookingId, CancellationToken token);
    Task<List<Booking>> UpcomingOfAsync(string phone, DateOnly from, CancellationToken token);
    Task<List<Booking>> PendingOnAsync(DateOnly date, CancellationToken token);
    void Add(PaymentGatewayConfig config);
    void Add(BookingPayment payment);
    Task SaveAsync(CancellationToken token);
}

public class PaymentRepository(AppDbContext db) : IPaymentRepository
{
    public Task<PaymentGatewayConfig?> GatewayAsync(CancellationToken token) =>
        db.PaymentGatewayConfigs.FirstOrDefaultAsync(token);

    public Task<BookingPayment?> FindAsync(Guid id, CancellationToken token) =>
        db.BookingPayments.FirstOrDefaultAsync(p => p.Id == id, token);

    public Task<BookingPayment?> FindByReferenceAsync(string reference, CancellationToken token) =>
        db.BookingPayments.FirstOrDefaultAsync(p => p.Reference == reference, token);

    public Task<BookingPayment?> LatestOfAsync(Guid bookingId, CancellationToken token) =>
        db.BookingPayments.Where(p => p.BookingId == bookingId)
            .OrderByDescending(p => p.CreatedAt).FirstOrDefaultAsync(token);

    public Task<Booking?> BookingAsync(Guid id, CancellationToken token) =>
        Detailed().FirstOrDefaultAsync(b => b.Id == id, token);

    public Task<List<BookingPayment>> PaymentsOfAsync(Guid bookingId, CancellationToken token) =>
        db.BookingPayments.Where(p => p.BookingId == bookingId).OrderBy(p => p.CreatedAt).ToListAsync(token);

    public Task<List<Booking>> UpcomingOfAsync(string phone, DateOnly from, CancellationToken token) =>
        Detailed().Where(b => b.Customer!.Phone == phone && b.Source != BookingSource.Class && b.Date >= from
                && (b.Status == BookingStatus.Pending || b.Status == BookingStatus.Confirmed))
            .OrderBy(b => b.Date).ThenBy(b => b.StartHour).Take(20).ToListAsync(token);

    public Task<List<Booking>> PendingOnAsync(DateOnly date, CancellationToken token) =>
        Detailed().Where(b => b.Date == date && b.Source != BookingSource.Class && b.Status == BookingStatus.Pending && b.HoldExpiresAt == null)
            .OrderBy(b => b.StartHour).ToListAsync(token);

    public void Add(PaymentGatewayConfig config) => db.PaymentGatewayConfigs.Add(config);

    public void Add(BookingPayment payment) => db.BookingPayments.Add(payment);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);

    private IQueryable<Booking> Detailed() => db.Bookings.Include(b => b.Court).Include(b => b.Customer);
}
