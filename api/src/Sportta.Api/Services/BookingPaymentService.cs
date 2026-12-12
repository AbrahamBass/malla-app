using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Infrastructure.Payments;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class BookingPaymentService(
    IPaymentRepository payments,
    IBookingRepository bookings,
    IAvailabilityRepository availability,
    BusinessCalendar calendar,
    PaymentGatewayService gateway,
    IFactusPayClient factus,
    IJobQueue jobs,
    FactusLimits limits,
    TimeProvider clock,
    ILogger<BookingPaymentService> logger)
{
    private static readonly TimeSpan QrLifetime = TimeSpan.FromMinutes(20);
    private static readonly PaymentMethod[] Accepted = [PaymentMethod.Cash, PaymentMethod.CardTerminal, PaymentMethod.Transfer];
    private static readonly BookingStatus[] Payable = [BookingStatus.Pending, BookingStatus.Confirmed];

    public async Task<BookingDetailResponse> GetAsync(Guid id, CancellationToken token)
    {
        var booking = await FindAsync(id, token);
        return Describe(booking, await payments.PaymentsOfAsync(id, token));
    }

    public async Task<BookingPaymentResponse> AddAsync(Guid id, AddPaymentRequest request, CancellationToken token)
    {
        if (!Accepted.Contains(request.Method))
            throw new DomainException("INVALID_METHOD", "El método de pago no es válido.");
        var booking = await FindAsync(id, token);
        if (!Payable.Contains(booking.Status))
            throw DomainException.Conflict("BOOKING_NOT_PAYABLE", "La reserva ya no admite pagos.");
        var existing = await payments.PaymentsOfAsync(id, token);
        EnsureWithinBalance(booking, existing, request.Amount);
        return request.Method == PaymentMethod.Transfer
            ? await RequestTransferAsync(booking, request.Amount, token)
            : await RecordImmediateAsync(booking, request, token);
    }

    private async Task<Booking> FindAsync(Guid id, CancellationToken token) =>
        await payments.BookingAsync(id, token)
            ?? throw DomainException.NotFound("BOOKING_NOT_FOUND", "La reserva no existe.");

    private void EnsureWithinBalance(Booking booking, IReadOnlyList<BookingPayment> existing, int amount)
    {
        var committed = existing.Where(p => p.Status == PaymentStatus.Paid || IsInFlight(p)).Sum(p => p.Amount);
        if (amount > booking.TotalPrice - committed)
            throw new DomainException("PAYMENT_TOO_HIGH", "El pago supera el saldo pendiente de la reserva.");
    }

    private bool IsInFlight(BookingPayment payment) =>
        payment.Status == PaymentStatus.Pending && payment.CreatedAt + QrLifetime > clock.GetUtcNow();

    private async Task<BookingPaymentResponse> RecordImmediateAsync(Booking booking, AddPaymentRequest request, CancellationToken token)
    {
        var payment = new BookingPayment
        {
            BookingId = booking.Id,
            Reference = $"MANUAL-{Guid.CreateVersion7():N}",
            Amount = request.Amount,
            Method = request.Method,
            Status = PaymentStatus.Paid,
            PaidAt = clock.GetUtcNow()
        };
        var concept = $"Reserva {booking.Court!.Name}";
        bookings.Add(payment, new CashMovement
        {
            Date = calendar.Today(await availability.BusinessAsync(token)),
            Concept = concept.Length <= 80 ? concept : concept[..80],
            Type = MovementType.Income,
            Category = MovementCategory.Booking,
            Method = request.Method,
            Amount = request.Amount,
            Source = MovementSource.Booking,
            BookingPaymentId = payment.Id
        });
        await bookings.SaveAsync(token);
        logger.LogInformation("Payment {PaymentId} recorded on booking {BookingId}", payment.Id, booking.Id);
        return Describe(payment);
    }

    private async Task<BookingPaymentResponse> RequestTransferAsync(Booking booking, int amount, CancellationToken token)
    {
        if (amount < limits.MinimumCharge)
            throw DomainException.Conflict("AMOUNT_NOT_CHARGEABLE", $"El valor mínimo para pagar por transferencia es ${limits.MinimumCharge:N0}.");
        if (amount > limits.MaximumCharge)
            throw DomainException.Conflict("AMOUNT_NOT_CHARGEABLE", $"El valor máximo para pagar por transferencia es ${limits.MaximumCharge:N0}.");
        var credentials = await gateway.CredentialsAsync(token);
        var payment = new BookingPayment
        {
            BookingId = booking.Id,
            Reference = $"BK-{Guid.CreateVersion7():N}",
            Amount = amount,
            Method = PaymentMethod.Qr
        };
        payments.Add(payment);
        jobs.Enqueue(PaymentSettlement.JobType, new VerifyPayment(payment.Id, true), PaymentSettlement.WatchEvery, PaymentSettlement.MaxAttempts);
        await payments.SaveAsync(token);
        return await ChargeAsync(credentials, payment, token);
    }

    private async Task<BookingPaymentResponse> ChargeAsync(FactusCredentials credentials, BookingPayment payment, CancellationToken token)
    {
        try
        {
            var collection = await factus.CreateAsync(credentials, payment.Reference, payment.Amount, QrLifetime, token);
            payment.Qr = collection.Qr;
            payment.BrebKey = collection.BrebKey;
            await payments.SaveAsync(token);
            return Describe(payment);
        }
        catch (Exception exception) when (!token.IsCancellationRequested)
        {
            payment.Status = PaymentStatus.Failed;
            await payments.SaveAsync(CancellationToken.None);
            logger.LogError(exception, "Charge for payment {PaymentId} failed", payment.Id);
            throw exception as DomainException
                ?? new DomainException("PAYMENT_PROVIDER_ERROR", "No fue posible generar el cobro. Intenta de nuevo.", StatusCodes.Status502BadGateway);
        }
    }

    private static BookingDetailResponse Describe(Booking booking, IReadOnlyList<BookingPayment> all)
    {
        var shown = all.Where(p => p.Status != PaymentStatus.Failed).OrderBy(p => p.CreatedAt).ToList();
        var paid = shown.Where(p => p.Status == PaymentStatus.Paid).Sum(p => p.Amount);
        return new BookingDetailResponse(
            booking.Id, booking.CourtId, booking.Date, booking.StartHour, booking.EndHour, booking.Status,
            booking.TotalPrice, paid, Math.Max(booking.TotalPrice - paid, 0),
            booking.Customer!.FullName, booking.Customer.Phone, [.. shown.Select(Describe)]);
    }

    private static BookingPaymentResponse Describe(BookingPayment payment) =>
        new(payment.Id, payment.Method == PaymentMethod.Qr ? PaymentMethod.Transfer : payment.Method, payment.Amount,
            payment.Status, payment.CreatedAt, payment.PaidAt, payment.Qr, payment.BrebKey);
}
