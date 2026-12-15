using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Infrastructure.Notifications;
using Sportta.Api.Infrastructure.Payments;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class PaymentGatewayService(
    IPaymentRepository payments,
    SecretBox secrets,
    FactusTokens tokens,
    IConfiguration configuration,
    ILogger<PaymentGatewayService> logger)
{
    private const int WebhookKeyBytes = 32;

    public async Task<GatewayStatusResponse> StatusAsync(CancellationToken token)
    {
        var config = await payments.GatewayAsync(token);
        return new GatewayStatusResponse(config is not null, config?.Email);
    }

    public async Task<GatewayWebhookResponse> SaveAsync(GatewayRequest request, CancellationToken token)
    {
        var config = await payments.GatewayAsync(token);
        if (config is null)
        {
            config = new PaymentGatewayConfig { Email = "", EncryptedPassword = "", WebhookKeyHash = "" };
            payments.Add(config);
        }

        var key = Convert.ToHexString(RandomNumberGenerator.GetBytes(WebhookKeyBytes));
        config.Email = request.Email.Trim();
        config.EncryptedPassword = secrets.Seal(request.Password);
        config.WebhookKeyHash = HashOf(key);
        await payments.SaveAsync(token);
        tokens.Forget(config.BusinessId);
        logger.LogInformation("Payment gateway saved for business {BusinessId}", config.BusinessId);
        var origin = (configuration["App:PublicUrl"] ?? "").TrimEnd('/');
        return new GatewayWebhookResponse($"{origin}/api/webhooks/factus/{config.BusinessId}?key={key}", key);
    }

    public async Task<FactusCredentials> CredentialsAsync(CancellationToken token)
    {
        var config = await payments.GatewayAsync(token)
            ?? throw DomainException.Conflict("PAYMENTS_NOT_CONFIGURED", "El negocio no tiene configurado Factus Pay.");
        return new FactusCredentials(config.BusinessId, config.Email, secrets.Open(config.EncryptedPassword));
    }

    public async Task<bool> IsWebhookKeyAsync(string key, CancellationToken token)
    {
        var config = await payments.GatewayAsync(token);
        return config is not null && CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(config.WebhookKeyHash), Encoding.UTF8.GetBytes(HashOf(key)));
    }

    private static string HashOf(string key) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(key)));
}

public record VerifyPayment(Guid PaymentId, bool KeepWatching);

public class PaymentSettlement(
    IPaymentRepository payments,
    IBookingRepository bookings,
    IAvailabilityRepository availability,
    PaymentGatewayService gateway,
    IFactusPayClient factus,
    IClassPaymentHooks classes,
    AgentNotifier notifier,
    BusinessCalendar calendar,
    IJobQueue jobs,
    TimeProvider clock,
    ILogger<PaymentSettlement> logger)
{
    public const string JobType = "payment.verify";
    public const int MaxAttempts = 12;
    public static readonly TimeSpan WatchEvery = TimeSpan.FromMinutes(2);

    public async Task VerifyAsync(VerifyPayment request, CancellationToken token)
    {
        var payment = await payments.FindAsync(request.PaymentId, token);
        var isSettled = payment?.Status is PaymentStatus.Paid or PaymentStatus.NeedsReview;
        var isAbandoned = payment?.Status == PaymentStatus.Failed && request.KeepWatching;
        if (payment is null || isSettled || isAbandoned)
            return;
        var booking = await payments.BookingAsync(payment.BookingId, token)
            ?? throw new InvalidOperationException($"Payment {payment.Id} has no booking.");
        var collection = await factus.GetAsync(await gateway.CredentialsAsync(token), payment.Reference, token);

        if (collection.IsPaid && collection.Amount >= payment.Amount)
            await SettleAsync(payment, booking, token);
        else if (collection.HasFailed || HasLapsed(payment, booking))
            await AbandonAsync(payment, booking, token);
        else if (request.KeepWatching)
            jobs.Enqueue(JobType, request, WatchEvery, MaxAttempts);

        await payments.SaveAsync(token);
    }

    private async Task SettleAsync(BookingPayment payment, Booking booking, CancellationToken token)
    {
        var isClass = booking.Source == BookingSource.Class;
        var canKeepSlot = isClass
            ? await classes.AcceptPaymentAsync(payment.Id, token)
            : booking.Status != BookingStatus.Cancelled || await IsStillFreeAsync(booking, token);
        payment.Status = canKeepSlot ? PaymentStatus.Paid : PaymentStatus.NeedsReview;
        payment.PaidAt = clock.GetUtcNow();
        if (canKeepSlot && booking.Status is BookingStatus.Cancelled or BookingStatus.Pending)
        {
            booking.Status = BookingStatus.Pending;
            booking.HoldExpiresAt = null;
        }

        var business = await availability.BusinessAsync(token);
        bookings.Add(new CashMovement
        {
            Date = calendar.Today(business),
            Concept = isClass ? "Pago QR de clase" : "Pago QR de reserva",
            Type = MovementType.Income,
            Category = isClass ? MovementCategory.Class : MovementCategory.Booking,
            Method = PaymentMethod.Qr,
            Amount = payment.Amount,
            Source = MovementSource.Booking,
            BookingPaymentId = payment.Id
        });
        await notifier.NotifyAsync(
            canKeepSlot ? AgentEvents.PaymentSettled : AgentEvents.PaymentNeedsReview, booking.Id, payment.Id, token);
        if (!canKeepSlot)
            logger.LogWarning("Payment {PaymentId} arrived after booking {BookingId} lost its slot", payment.Id, booking.Id);
    }

    private async Task<bool> IsStillFreeAsync(Booking booking, CancellationToken token) =>
        !(await bookings.BlockingOnAsync(booking.Date, token)).Any(other =>
            other.Id != booking.Id && other.CourtId == booking.CourtId
            && other.StartHour < booking.EndHour && booking.StartHour < other.EndHour);

    private bool HasLapsed(BookingPayment payment, Booking booking) =>
        booking.Status == BookingStatus.Cancelled || booking.HoldExpiresAt < clock.GetUtcNow()
        || booking.Source == BookingSource.Class && payment.CreatedAt + ClassRules.SeatHold < clock.GetUtcNow();

    private async Task AbandonAsync(BookingPayment payment, Booking booking, CancellationToken token)
    {
        payment.Status = PaymentStatus.Failed;
        if (booking is { Status: BookingStatus.Pending, HoldExpiresAt: not null })
            booking.Status = BookingStatus.Cancelled;
        if (booking.Source == BookingSource.Class)
            await classes.PaymentAbandonedAsync(payment.Id, token);
    }
}

public class VerifyPaymentJob(PaymentSettlement settlement) : IJobHandler
{
    public string Type => PaymentSettlement.JobType;

    public Task HandleAsync(string payload, CancellationToken token) =>
        settlement.VerifyAsync(JsonSerializer.Deserialize<VerifyPayment>(payload)!, token);
}
