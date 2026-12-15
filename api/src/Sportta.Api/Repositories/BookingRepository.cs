using Microsoft.EntityFrameworkCore;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface IBookingRepository
{
    Task<List<BookingResponse>> ListAsync(DateOnly from, DateOnly to, DateTimeOffset now, CancellationToken token);
    Task<List<Booking>> BlockingOnAsync(DateOnly date, CancellationToken token);
    Task<List<AvailabilityException>> ExceptionsOnAsync(DateOnly date, CancellationToken token);
    Task<List<Rate>> RatesOnAsync(DateOnly date, CancellationToken token);
    Task<Booking?> FindAsync(Guid id, CancellationToken token);
    Task<Customer?> FindCustomerAsync(string phone, CancellationToken token);
    Task<Customer?> FindCustomerByIdAsync(Guid id, CancellationToken token);
    Task<int> PaidAmountAsync(Guid bookingId, CancellationToken token);
    void Add(Booking booking);
    void Add(Customer customer);
    void Add(BookingPayment payment, CashMovement movement);
    void Add(CashMovement movement);
    Task SaveAsync(CancellationToken token);
}

public class BookingRepository(AppDbContext db) : IBookingRepository
{
    public Task<List<BookingResponse>> ListAsync(DateOnly from, DateOnly to, DateTimeOffset now, CancellationToken token) =>
        db.Bookings.AsNoTracking()
            .Where(b => b.Date >= from && b.Date <= to)
            .OrderBy(b => b.Date).ThenBy(b => b.StartHour)
            .Select(b => new BookingResponse(
                b.Id,
                b.CourtId,
                b.Date,
                b.StartHour,
                b.EndHour,
                b.Status == BookingStatus.Pending && b.HoldExpiresAt < now ? BookingStatus.Cancelled : b.Status,
                b.TotalPrice,
                b.Customer!.FullName,
                b.Source == BookingSource.Class))
            .ToListAsync(token);

    public Task<List<Booking>> BlockingOnAsync(DateOnly date, CancellationToken token) =>
        db.Bookings
            .Where(b => b.Date == date && b.Status != BookingStatus.Cancelled && b.Status != BookingStatus.NoShow)
            .ToListAsync(token);

    public Task<List<AvailabilityException>> ExceptionsOnAsync(DateOnly date, CancellationToken token) =>
        db.AvailabilityExceptions.AsNoTracking().Where(e => e.Date == date).ToListAsync(token);

    public Task<List<Rate>> RatesOnAsync(DateOnly date, CancellationToken token)
    {
        var weekday = date.DayOfWeek;
        return db.Rates.AsNoTracking().Where(r => r.Date == date || r.Weekday == weekday).ToListAsync(token);
    }

    public Task<Booking?> FindAsync(Guid id, CancellationToken token) =>
        db.Bookings.FirstOrDefaultAsync(b => b.Id == id, token);

    public Task<Customer?> FindCustomerAsync(string phone, CancellationToken token) =>
        db.Customers.FirstOrDefaultAsync(c => c.Phone == phone, token);

    public Task<Customer?> FindCustomerByIdAsync(Guid id, CancellationToken token) =>
        db.Customers.FirstOrDefaultAsync(c => c.Id == id, token);

    public async Task<int> PaidAmountAsync(Guid bookingId, CancellationToken token) =>
        await db.BookingPayments
            .Where(p => p.BookingId == bookingId && p.Status == PaymentStatus.Paid)
            .SumAsync(p => (int?)p.Amount, token) ?? 0;

    public void Add(Booking booking) => db.Bookings.Add(booking);

    public void Add(Customer customer) => db.Customers.Add(customer);

    public void Add(CashMovement movement) => db.CashMovements.Add(movement);

    public void Add(BookingPayment payment, CashMovement movement)
    {
        db.BookingPayments.Add(payment);
        db.CashMovements.Add(movement);
    }

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}
