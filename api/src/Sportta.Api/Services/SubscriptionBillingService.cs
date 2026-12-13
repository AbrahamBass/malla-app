using System.Text.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Infrastructure.Payments;
using Sportta.Api.Infrastructure.Subscriptions;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public record VerifyCharge(Guid ChargeId, bool KeepWatching);

public class SubscriptionBillingService(
    ISubscriptionRepository subscriptions,
    ITenantContext tenant,
    PlatformPayments platformPayments,
    IFactusPayClient factus,
    FactusLimits limits,
    IJobQueue jobs,
    SubscriptionGate gate,
    TimeProvider clock,
    ILogger<SubscriptionBillingService> logger)
{
    public const string JobType = "subscription.verify";
    public const int MaxAttempts = 12;
    public static readonly TimeSpan WatchEvery = TimeSpan.FromMinutes(3);
    private const int InvoicesShown = 24;
    private const string FactusActor = "factus";

    public async Task<SubscriptionStatusResponse> StatusAsync(CancellationToken token)
    {
        var subscription = await subscriptions.FindAsync(CurrentBusiness(), token) ?? throw SubscriptionNotFound();
        return Describe(subscription, clock.GetUtcNow());
    }

    public async Task<List<InvoiceResponse>> InvoicesAsync(CancellationToken token) =>
        Describe(await subscriptions.InvoicesAsync(CurrentBusiness(), InvoicesShown, token));

    public async Task<SubscriptionChargeResponse> ChargeAsync(CancellationToken token)
    {
        var now = clock.GetUtcNow();
        var businessId = CurrentBusiness();
        var subscription = await subscriptions.FindAsync(businessId, token) ?? throw SubscriptionNotFound();
        EnsureCanPay(subscription, now);
        var period = subscription.NextPeriod(now);
        var invoice = await subscriptions.PendingInvoiceAsync(businessId, token);
        if (invoice is not null && await subscriptions.LiveChargeAsync(invoice.Id, now, token) is { } live)
            return Describe(live, invoice, period);

        invoice ??= await NewInvoiceAsync(businessId, subscription.MonthlyPrice, "platform", token);
        EnsureChargeable(invoice.Amount);
        var credentials = platformPayments.Credentials();
        var charge = new SubscriptionCharge
        {
            BusinessId = businessId,
            InvoiceId = invoice.Id,
            Reference = $"SUB-{invoice.Id:N}-{await subscriptions.ChargeCountAsync(invoice.Id, token) + 1}",
            ExpiresAt = now + platformPayments.QrLifetime
        };
        subscriptions.Add(charge);
        jobs.Enqueue(JobType, new VerifyCharge(charge.Id, true), WatchEvery, MaxAttempts);
        await subscriptions.SaveAsync(token);
        return await RequestQrAsync(credentials, charge, invoice, period, token);
    }

    public async Task<SubscriptionStatusResponse> VerifyNowAsync(CancellationToken token)
    {
        var businessId = CurrentBusiness();
        var now = clock.GetUtcNow();
        var invoice = await subscriptions.PendingInvoiceAsync(businessId, token);
        if (invoice is not null && await subscriptions.LiveChargeAsync(invoice.Id, now, token) is { } live)
            await VerifyAsync(new VerifyCharge(live.Id, false), token);
        return await StatusAsync(token);
    }

    public async Task VerifyAsync(VerifyCharge request, CancellationToken token)
    {
        var charge = await subscriptions.FindChargeAsync(request.ChargeId, token);
        if (charge is null || charge.Status != ChargeStatus.Pending)
            return;
        var invoice = await subscriptions.FindInvoiceAsync(charge.InvoiceId, token)
            ?? throw new InvalidOperationException($"Charge {charge.Id} has no invoice.");
        var collection = await factus.GetAsync(platformPayments.Credentials(), charge.Reference, token);
        var now = clock.GetUtcNow();

        if (collection.IsPaid)
            await SettleAsync(charge, invoice, collection.Amount, now, token);
        else if (collection.HasFailed)
            charge.Status = ChargeStatus.Failed;
        else if (now >= charge.ExpiresAt)
            charge.Status = ChargeStatus.Expired;
        else if (request.KeepWatching)
            jobs.Enqueue(JobType, request, WatchEvery, MaxAttempts);

        await subscriptions.SaveAsync(token);
        gate.Forget(charge.BusinessId);
    }

    public async Task<InvoiceResponse> RegisterManualPaymentAsync(
        Guid businessId, ManualPaymentRequest request, Guid actor, CancellationToken token)
    {
        var now = clock.GetUtcNow();
        var subscription = await subscriptions.FindForUpdateAsync(businessId, token) ?? throw SubscriptionNotFound();
        if (subscription.Status == SubscriptionStatus.Canceled)
            throw DomainException.Conflict("SUBSCRIPTION_CANCELED", "La suscripción está cancelada.");
        var owner = $"platform:{actor}";
        var invoice = await subscriptions.PendingInvoiceAsync(businessId, token)
            ?? await NewInvoiceAsync(businessId, request.Amount ?? subscription.MonthlyPrice, owner, token);
        invoice.Amount = request.Amount ?? invoice.Amount;
        var period = subscription.ApplyPayment(now);
        invoice.MarkPaid(period, InvoiceMethods.Manual, now);
        invoice.RegisteredBy = owner;
        invoice.Note = request.Note?.Trim();
        Record(businessId, SubscriptionEventTypes.ManualPayment, $"{invoice.Amount}{NoteSuffix(invoice.Note)}", owner, now);
        await subscriptions.SaveAsync(token);
        logger.LogInformation("Manual payment applied to business {BusinessId} invoice {InvoiceId}", businessId, invoice.Id);
        return Describe(invoice);
    }

    private async Task SettleAsync(
        SubscriptionCharge charge, SubscriptionInvoice invoice, decimal paidAmount, DateTimeOffset now, CancellationToken token)
    {
        charge.PaidAt = now;
        if (paidAmount < invoice.Amount)
        {
            Flag(charge, SubscriptionEventTypes.ShortPayment, $"{charge.Reference} pagó {paidAmount:0} de {invoice.Amount}", now);
            return;
        }

        if (invoice.Status != InvoiceStatus.Pending)
        {
            charge.Status = ChargeStatus.Paid;
            Record(charge.BusinessId, SubscriptionEventTypes.DuplicatePayment, charge.Reference, FactusActor, now);
            logger.LogWarning("Charge {ChargeId} was paid after invoice {InvoiceId} was settled", charge.Id, invoice.Id);
            return;
        }

        var subscription = await subscriptions.FindForUpdateAsync(charge.BusinessId, token)
            ?? throw new InvalidOperationException($"Charge {charge.Id} has no subscription.");
        if (subscription.Status == SubscriptionStatus.Canceled || !subscription.CanRenew(now))
        {
            Flag(charge, SubscriptionEventTypes.DuplicatePayment, $"{charge.Reference} no se pudo aplicar", now);
            return;
        }


        invoice.MarkPaid(subscription.ApplyPayment(now), InvoiceMethods.Factus, now);
        charge.Status = ChargeStatus.Paid;
        Record(charge.BusinessId, SubscriptionEventTypes.PaymentApplied, $"{invoice.Amount}", FactusActor, now);
        logger.LogInformation("Charge {ChargeId} settled invoice {InvoiceId}", charge.Id, invoice.Id);
    }

    private void Flag(SubscriptionCharge charge, string type, string detail, DateTimeOffset now)
    {
        charge.Status = ChargeStatus.NeedsReview;
        Record(charge.BusinessId, type, detail, FactusActor, now);
        logger.LogWarning("Charge {ChargeId} needs review: {EventType}", charge.Id, type);
    }

    private async Task<SubscriptionChargeResponse> RequestQrAsync(
        FactusCredentials credentials, SubscriptionCharge charge, SubscriptionInvoice invoice, BillingPeriod period, CancellationToken token)
    {
        try
        {
            var collection = await factus.CreateAsync(credentials, charge.Reference, invoice.Amount, platformPayments.QrLifetime, token);
            charge.Qr = collection.Qr;
            charge.BrebKey = collection.BrebKey;
            await subscriptions.SaveAsync(token);
            return Describe(charge, invoice, period);
        }
        catch (Exception exception) when (!token.IsCancellationRequested)
        {
            charge.Status = ChargeStatus.Failed;
            await subscriptions.SaveAsync(CancellationToken.None);
            logger.LogError(exception, "Subscription charge {ChargeId} failed", charge.Id);
            throw exception as DomainException
                ?? new DomainException("PAYMENT_PROVIDER_ERROR", "No fue posible generar el cobro. Intenta de nuevo.", StatusCodes.Status502BadGateway);
        }
    }

    private async Task<SubscriptionInvoice> NewInvoiceAsync(Guid businessId, int amount, string actor, CancellationToken token)
    {
        var invoice = new SubscriptionInvoice
        {
            BusinessId = businessId,
            Sequence = await subscriptions.LastSequenceAsync(businessId, token) + 1,
            Amount = amount,
            CreatedAt = clock.GetUtcNow()
        };
        subscriptions.Add(invoice);
        Record(businessId, SubscriptionEventTypes.InvoiceCreated, $"#{invoice.Sequence} {amount}", actor, invoice.CreatedAt);
        return invoice;
    }

    private void EnsureCanPay(Subscription subscription, DateTimeOffset now)
    {
        if (subscription.Status == SubscriptionStatus.Canceled)
            throw DomainException.Conflict("SUBSCRIPTION_CANCELED", "La suscripción está cancelada. Contáctanos.");
        if (subscription.Status == SubscriptionStatus.Suspended)
            throw DomainException.Conflict("SUBSCRIPTION_SUSPENDED", "La suscripción está suspendida. Contáctanos.");
        if (!subscription.CanRenew(now))
            throw DomainException.Conflict("SUBSCRIPTION_NOT_RENEWABLE", "Ya tienes un mes pagado por adelantado.");
    }

    private void EnsureChargeable(int amount)
    {
        if (amount < limits.MinimumCharge || amount > limits.MaximumCharge)
            throw DomainException.Conflict("AMOUNT_NOT_CHARGEABLE", "El valor de la mensualidad no se puede cobrar por QR.");
    }

    private Guid CurrentBusiness() =>
        tenant.BusinessId ?? throw new DomainException("TENANT_REQUIRED", "No hay negocio en la sesión.", StatusCodes.Status401Unauthorized);

    private void Record(Guid businessId, string type, string? detail, string actor, DateTimeOffset now) =>
        subscriptions.Record(new SubscriptionEvent { BusinessId = businessId, Type = type, Detail = detail, Actor = actor, OccurredAt = now });

    private static string NoteSuffix(string? note) => string.IsNullOrWhiteSpace(note) ? "" : $" · {note}";

    private static DomainException SubscriptionNotFound() =>
        DomainException.NotFound("SUBSCRIPTION_NOT_FOUND", "El negocio no tiene suscripción.");

    private static SubscriptionStatusResponse Describe(Subscription subscription, DateTimeOffset now)
    {
        var access = subscription.AccessAt(now);
        var canPay = subscription.Status == SubscriptionStatus.Active && subscription.CanRenew(now);
        var next = canPay ? subscription.NextPeriod(now) : (BillingPeriod?)null;
        return new SubscriptionStatusResponse(
            access.State.ToString(),
            subscription.Status.ToString(),
            access.Reason == BlockReason.None ? null : access.Reason.ToString(),
            access.ValidUntil,
            access.BlockedAt,
            access.DaysLeft,
            subscription.MonthlyPrice,
            subscription.HasPaid,
            canPay,
            next?.Start,
            next?.End);
    }

    private static SubscriptionChargeResponse Describe(SubscriptionCharge charge, SubscriptionInvoice invoice, BillingPeriod period) =>
        new(invoice.Id, invoice.Amount, charge.Qr, charge.BrebKey, charge.ExpiresAt, period.Start, period.End);

    public static InvoiceResponse Describe(SubscriptionInvoice invoice) =>
        new(invoice.Id, invoice.Sequence, invoice.Amount, invoice.Status.ToString(), invoice.PeriodStart,
            invoice.PeriodEnd, invoice.PaidAt, invoice.Method, invoice.CreatedAt);

    public static List<InvoiceResponse> Describe(IEnumerable<SubscriptionInvoice> invoices) =>
        invoices.Select(Describe).ToList();
}

public class VerifySubscriptionChargeJob(SubscriptionBillingService billing) : IJobHandler
{
    public string Type => SubscriptionBillingService.JobType;

    public Task HandleAsync(string payload, CancellationToken token) =>
        billing.VerifyAsync(JsonSerializer.Deserialize<VerifyCharge>(payload)!, token);
}
