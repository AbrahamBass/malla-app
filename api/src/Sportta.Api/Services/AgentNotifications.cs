using System.Security.Cryptography;
using System.Text.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Infrastructure.Notifications;
using Sportta.Api.Infrastructure.Payments;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public record AgentNotification(string Event, Guid BookingId, Guid PaymentId);

public class AgentWebhookService(IAccountRepository accounts, ITenantContext tenant, SecretBox secrets, ILogger<AgentWebhookService> logger)
{
    private const int SecretBytes = 32;

    public async Task<AgentWebhookStatusResponse> StatusAsync(CancellationToken token)
    {
        var url = (await CurrentAsync(token)).AgentWebhookUrl;
        return new AgentWebhookStatusResponse(url, url is not null);
    }

    public async Task<AgentWebhookResponse> SaveAsync(AgentWebhookRequest request, CancellationToken token)
    {
        var url = request.Url.Trim();
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https"))
            throw new DomainException("INVALID_WEBHOOK_URL", "La dirección debe ser una URL completa que empiece por http:// o https://.");
        var business = await CurrentAsync(token);
        var secret = Convert.ToHexString(RandomNumberGenerator.GetBytes(SecretBytes));
        business.AgentWebhookUrl = url;
        business.AgentWebhookSecret = secrets.Seal(secret);
        await accounts.SaveAsync(token);
        logger.LogInformation("Agent webhook configured for business {BusinessId}", business.Id);
        return new AgentWebhookResponse(url, secret);
    }

    public async Task RemoveAsync(CancellationToken token)
    {
        var business = await CurrentAsync(token);
        business.AgentWebhookUrl = null;
        business.AgentWebhookSecret = null;
        await accounts.SaveAsync(token);
        logger.LogInformation("Agent webhook removed for business {BusinessId}", business.Id);
    }

    private async Task<Business> CurrentAsync(CancellationToken token) =>
        await accounts.FindBusinessAsync(tenant.BusinessId ?? Guid.Empty, token)
            ?? throw DomainException.NotFound("BUSINESS_NOT_FOUND", "El negocio no existe.");
}

public class AgentNotifier(IAccountRepository accounts, IJobQueue jobs, ITenantContext tenant)
{
    public const string JobType = "agent.notify";
    public const int MaxAttempts = 6;

    public async Task NotifyAsync(string eventName, Guid bookingId, Guid paymentId, CancellationToken token)
    {
        var business = await accounts.FindBusinessAsync(tenant.BusinessId ?? Guid.Empty, token);
        if (business?.AgentWebhookUrl is null)
            return;
        jobs.Enqueue(JobType, new AgentNotification(eventName, bookingId, paymentId), TimeSpan.Zero, MaxAttempts);
    }
}

public class AgentNotifyJob(
    IAccountRepository accounts,
    IPaymentRepository payments,
    IClassRepository classes,
    IBookingRepository bookingRepository,
    ITenantContext tenant,
    SecretBox secrets,
    IAgentWebhookClient client) : IJobHandler
{
    public string Type => AgentNotifier.JobType;

    public async Task HandleAsync(string payload, CancellationToken token)
    {
        var notification = JsonSerializer.Deserialize<AgentNotification>(payload)
            ?? throw new InvalidOperationException("The notification payload is unreadable.");
        var business = await accounts.FindBusinessAsync(tenant.BusinessId ?? Guid.Empty, token);
        if (business is not { AgentWebhookUrl: { } url, AgentWebhookSecret: { } sealedSecret })
            return;
        var booking = await payments.BookingAsync(notification.BookingId, token)
            ?? throw new InvalidOperationException($"Booking {notification.BookingId} was not found.");
        var all = await payments.PaymentsOfAsync(booking.Id, token);
        var payment = all.Single(p => p.Id == notification.PaymentId);
        var paid = all.Where(p => p.Status == PaymentStatus.Paid).Sum(p => p.Amount);
        var total = booking.TotalPrice;
        var customer = booking.Customer!;
        if (booking.Source == BookingSource.Class)
        {
            var enrollment = await classes.EnrollmentOfPaymentAsync(payment.Id, token);
            total = enrollment?.SeatPrice ?? payment.Amount;
            paid = payment.Status == PaymentStatus.Paid ? payment.Amount : 0;
            customer = payment.CustomerId is { } payer ? await bookingRepository.FindCustomerByIdAsync(payer, token) ?? customer : customer;
        }

        var body = new AgentWebhookPayload(
            notification.Event,
            business.Id,
            new AgentWebhookBooking(booking.Id, booking.Court!.Name, booking.Date, booking.StartHour, booking.EndHour,
                booking.Status, total, paid, Math.Max(total - paid, 0)),
            new AgentWebhookPayment(payment.Id, payment.Method == PaymentMethod.Qr ? PaymentMethod.Transfer : payment.Method,
                payment.Amount, payment.Status),
            new AgentWebhookCustomer(customer.FullName, customer.Phone));
        await client.SendAsync(url, secrets.Open(sealedSecret), notification.Event, payment.Id, body, token);
    }
}
