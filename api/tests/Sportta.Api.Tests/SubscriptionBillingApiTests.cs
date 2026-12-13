using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Tests;

public class SubscriptionBillingApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private static readonly TimeSpan Tolerance = TimeSpan.FromMinutes(2);
    private readonly ApiFactory _api;

    public SubscriptionBillingApiTests(ApiFactory api)
    {
        _api = api;
        _api.Clock.Reset();
        _api.Factus.IsDown = false;
    }

    [Fact]
    public async Task Shows_the_trial_to_the_business()
    {
        var (_, staff) = await NewBusiness();

        var status = await staff.GetFromJsonAsync<SubscriptionStatusResponse>("/api/subscription");

        Assert.Equal("Trial", status!.Access);
        Assert.Equal(15, status.DaysLeft);
        Assert.Equal(SubscriptionTerms.DefaultMonthlyPrice, status.MonthlyPrice);
        Assert.True(status.CanPay);
        Assert.False(status.HasPaid);
    }

    [Fact]
    public async Task Lets_a_receptionist_read_the_status_but_not_pay()
    {
        var (created, _) = await NewBusiness();
        var receptionist = _api.ClientFor(created.BusinessId, "Receptionist");

        Assert.Equal(HttpStatusCode.OK, (await receptionist.GetAsync("/api/subscription")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await receptionist.PostAsync("/api/subscription/charge", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await receptionist.GetAsync("/api/subscription/invoices")).StatusCode);
    }

    [Fact]
    public async Task Creates_the_qr_for_the_monthly_price()
    {
        var (created, staff) = await NewBusiness();

        var charge = await Charge(staff);

        Assert.Equal(SubscriptionTerms.DefaultMonthlyPrice, charge.Amount);
        Assert.False(string.IsNullOrEmpty(charge.Qr));
        Assert.Equal(created.TrialEndsAt, charge.PeriodStart);
        Assert.InRange(charge.ExpiresAt - DateTimeOffset.UtcNow, TimeSpan.FromHours(23), TimeSpan.FromHours(25));
        Assert.StartsWith("SUB-", Assert.Single(await ChargesOf(created.BusinessId)).Reference);
    }

    [Fact]
    public async Task Returns_the_same_qr_when_asked_twice()
    {
        var (created, staff) = await NewBusiness();

        var first = await Charge(staff);
        var second = await Charge(staff);

        Assert.Equal(first.InvoiceId, second.InvoiceId);
        Assert.Single(await ChargesOf(created.BusinessId));
        Assert.Single(await InvoicesOf(created.BusinessId));
    }

    [Fact]
    public async Task Extends_the_first_month_from_the_end_of_the_trial_when_the_webhook_confirms_payment()
    {
        var (created, staff) = await NewBusiness();
        await Charge(staff);
        var reference = (await ChargesOf(created.BusinessId)).Single().Reference;

        _api.Factus.MarkPaid(reference);
        Assert.Equal(HttpStatusCode.OK, await Webhook(reference));
        await RunJobs(created.BusinessId);

        var status = await staff.GetFromJsonAsync<SubscriptionStatusResponse>("/api/subscription");
        var invoice = Assert.Single((await staff.GetFromJsonAsync<List<InvoiceResponse>>("/api/subscription/invoices"))!);
        Assert.Equal("Paid", status!.Access);
        Assert.True(status.HasPaid);
        Assert.Equal("Paid", invoice.Status);
        Assert.Equal("factus", invoice.Method);
        Assert.Equal(created.TrialEndsAt, invoice.PeriodStart);
        Assert.Equal(created.TrialEndsAt.ToOffset(SubscriptionTerms.BillingOffset).AddMonths(1), invoice.PeriodEnd);
    }

    [Fact]
    public async Task Applies_a_payment_once_however_many_times_it_is_notified()
    {
        var (created, staff) = await NewBusiness();
        await Charge(staff);
        var reference = (await ChargesOf(created.BusinessId)).Single().Reference;
        _api.Factus.MarkPaid(reference);

        await Webhook(reference);
        await RunJobs(created.BusinessId);
        var once = (await staff.GetFromJsonAsync<SubscriptionStatusResponse>("/api/subscription"))!.ValidUntil;
        await Webhook(reference);
        await Webhook(reference);
        await RunJobs(created.BusinessId);

        var status = await staff.GetFromJsonAsync<SubscriptionStatusResponse>("/api/subscription");
        Assert.Equal(once, status!.ValidUntil);
        Assert.Single(await staff.GetFromJsonAsync<List<InvoiceResponse>>("/api/subscription/invoices") ?? []);
    }

    [Fact]
    public async Task Settles_when_the_business_presses_the_already_paid_button()
    {
        var (created, staff) = await NewBusiness();
        await Charge(staff);
        _api.Factus.MarkPaid((await ChargesOf(created.BusinessId)).Single().Reference);

        var response = await staff.PostAsync("/api/subscription/verify", null);
        var status = await response.Content.ReadFromJsonAsync<SubscriptionStatusResponse>();

        Assert.Equal("Paid", status!.Access);
    }

    [Fact]
    public async Task Does_nothing_when_the_business_presses_the_button_without_paying()
    {
        var (_, staff) = await NewBusiness();
        await Charge(staff);

        var status = await (await staff.PostAsync("/api/subscription/verify", null)).Content.ReadFromJsonAsync<SubscriptionStatusResponse>();

        Assert.Equal("Trial", status!.Access);
        Assert.False(status.HasPaid);
    }

    [Fact]
    public async Task Rejects_a_webhook_with_a_wrong_key()
    {
        var response = await _api.CreateClient().PostAsJsonAsync(
            "/api/webhooks/factus-platform?key=wrong", new { data = new { reference_code = "SUB-x" } });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Answers_ok_without_work_to_a_webhook_for_an_unknown_reference()
    {
        Assert.Equal(HttpStatusCode.OK, await Webhook("SUB-unknown"));
    }

    [Fact]
    public async Task Does_not_extend_when_the_amount_paid_is_short()
    {
        var (created, staff) = await NewBusiness();
        await Charge(staff);
        var reference = (await ChargesOf(created.BusinessId)).Single().Reference;
        _api.Factus.MarkPaid(reference, 1000);

        await Webhook(reference);
        await RunJobs(created.BusinessId);

        var status = await staff.GetFromJsonAsync<SubscriptionStatusResponse>("/api/subscription");
        Assert.False(status!.HasPaid);
        Assert.Equal(ChargeStatus.NeedsReview, (await ChargesOf(created.BusinessId)).Single().Status);
        Assert.Contains(await EventsOf(created.BusinessId), e => e.Type == SubscriptionEventTypes.ShortPayment);
    }

    [Fact]
    public async Task Creates_a_new_qr_for_the_same_invoice_when_the_first_one_expired()
    {
        var (created, staff) = await NewBusiness();
        var first = await Charge(staff);

        _api.Clock.Advance(TimeSpan.FromHours(25));
        var second = await Charge(staff);

        var charges = await ChargesOf(created.BusinessId);
        Assert.Equal(first.InvoiceId, second.InvoiceId);
        Assert.Equal(2, charges.Count);
        Assert.EndsWith("-2", charges.Last().Reference);
        Assert.Single(await InvoicesOf(created.BusinessId));
    }

    [Fact]
    public async Task Marks_an_expired_unpaid_charge_as_expired()
    {
        var (created, staff) = await NewBusiness();
        await Charge(staff);

        _api.Clock.Advance(TimeSpan.FromHours(25));
        await RunJobs(created.BusinessId);

        Assert.Equal(ChargeStatus.Expired, Assert.Single(await ChargesOf(created.BusinessId)).Status);
        Assert.Equal(InvoiceStatus.Pending, Assert.Single(await InvoicesOf(created.BusinessId)).Status);
    }

    [Fact]
    public async Task Flags_an_old_qr_paid_after_a_newer_one_already_settled_the_invoice()
    {
        var (created, staff) = await NewBusiness();
        await Charge(staff);
        _api.Clock.Advance(TimeSpan.FromHours(25));
        await Charge(staff);
        var references = (await ChargesOf(created.BusinessId)).Select(c => c.Reference).ToList();

        _api.Factus.MarkPaid(references[1]);
        await RunJobs(created.BusinessId, references[1]);
        var once = (await staff.GetFromJsonAsync<SubscriptionStatusResponse>("/api/subscription"))!.ValidUntil;
        _api.Factus.MarkPaid(references[0]);
        await RunJobs(created.BusinessId);

        var status = await staff.GetFromJsonAsync<SubscriptionStatusResponse>("/api/subscription");
        Assert.Equal(once, status!.ValidUntil);
        Assert.Contains(await EventsOf(created.BusinessId), e => e.Type == SubscriptionEventTypes.DuplicatePayment);
    }

    [Fact]
    public async Task Starts_the_paid_month_at_the_payment_date_when_the_business_was_already_blocked()
    {
        var (created, staff) = await NewBusiness();
        _api.Clock.Advance(TimeSpan.FromDays(21));
        await Charge(staff);
        _api.Factus.MarkPaid((await ChargesOf(created.BusinessId)).Single().Reference);

        await staff.PostAsync("/api/subscription/verify", null);

        var invoice = Assert.Single((await staff.GetFromJsonAsync<List<InvoiceResponse>>("/api/subscription/invoices"))!);
        var paidAt = DateTimeOffset.UtcNow.AddDays(21);
        Assert.InRange(invoice.PeriodStart!.Value - paidAt, -Tolerance, Tolerance);
        Assert.InRange(invoice.PeriodEnd!.Value - paidAt.AddMonths(1), -Tolerance, Tolerance);
    }

    [Fact]
    public async Task Keeps_the_chain_when_the_business_pays_inside_the_grace()
    {
        var (created, staff) = await NewBusiness();
        _api.Clock.Advance(TimeSpan.FromDays(18));
        await Charge(staff);
        _api.Factus.MarkPaid((await ChargesOf(created.BusinessId)).Single().Reference);

        await staff.PostAsync("/api/subscription/verify", null);

        var invoice = Assert.Single((await staff.GetFromJsonAsync<List<InvoiceResponse>>("/api/subscription/invoices"))!);
        Assert.Equal(created.TrialEndsAt, invoice.PeriodStart);
    }

    [Fact]
    public async Task Refuses_a_second_charge_when_a_month_is_already_paid_ahead()
    {
        var (created, staff) = await NewBusiness();
        await Charge(staff);
        _api.Factus.MarkPaid((await ChargesOf(created.BusinessId)).Single().Reference);
        await staff.PostAsync("/api/subscription/verify", null);

        var response = await staff.PostAsync("/api/subscription/charge", null);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("SUBSCRIPTION_NOT_RENEWABLE", await CodeOf(response));
    }

    [Fact]
    public async Task Offers_no_second_payment_right_after_paying_a_lapsed_business()
    {
        var (created, staff) = await NewBusiness();
        _api.Clock.Advance(TimeSpan.FromDays(21));
        await Charge(staff);
        _api.Factus.MarkPaid((await ChargesOf(created.BusinessId)).Single().Reference);
        var paid = await (await staff.PostAsync("/api/subscription/verify", null)).Content.ReadFromJsonAsync<SubscriptionStatusResponse>();

        var response = await staff.PostAsync("/api/subscription/charge", null);

        Assert.False(paid!.CanPay);
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Refuses_to_charge_a_suspended_business()
    {
        var (created, staff) = await NewBusiness();
        using var owner = await _api.OwnerClientAsync();
        await owner.PostAsync($"/api/platform/businesses/{created.BusinessId}/suspend", null);

        var response = await staff.PostAsync("/api/subscription/charge", null);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("SUBSCRIPTION_SUSPENDED", await CodeOf(response));
    }

    [Fact]
    public async Task Fails_clearly_when_the_provider_is_down_and_recovers_with_a_new_qr()
    {
        var (created, staff) = await NewBusiness();
        _api.Factus.IsDown = true;

        var failed = await staff.PostAsync("/api/subscription/charge", null);
        _api.Factus.IsDown = false;
        var recovered = await Charge(staff);

        Assert.Equal(HttpStatusCode.BadGateway, failed.StatusCode);
        Assert.False(string.IsNullOrEmpty(recovered.Qr));
        Assert.Single(await InvoicesOf(created.BusinessId));
        Assert.Equal([ChargeStatus.Failed, ChargeStatus.Pending], (await ChargesOf(created.BusinessId)).Select(c => c.Status));
    }

    [Fact]
    public async Task Registers_a_manual_payment_from_the_platform()
    {
        var (created, staff) = await NewBusiness();
        using var owner = await _api.OwnerClientAsync();

        var response = await ManualPayment(owner, created.BusinessId, new ManualPaymentRequest("Transferencia", null));
        var detail = await response.Content.ReadFromJsonAsync<PlatformBusinessDetailResponse>();

        var invoice = Assert.Single(detail!.Invoices);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("manual", invoice.Method);
        Assert.Equal(SubscriptionTerms.DefaultMonthlyPrice, invoice.Amount);
        Assert.Equal("Paid", detail.Business.Access);
        Assert.True(detail.Business.HasPaid);
        Assert.Contains(detail.Events, e => e.Type == SubscriptionEventTypes.ManualPayment && e.Detail!.EndsWith("Transferencia"));
        Assert.Equal("Paid", (await staff.GetFromJsonAsync<SubscriptionStatusResponse>("/api/subscription"))!.Access);
    }

    [Fact]
    public async Task Charges_a_different_amount_when_the_platform_owner_gives_one()
    {
        var (created, _) = await NewBusiness();
        using var owner = await _api.OwnerClientAsync();

        var detail = await (await ManualPayment(owner, created.BusinessId, new ManualPaymentRequest(null, 100_000)))
            .Content.ReadFromJsonAsync<PlatformBusinessDetailResponse>();

        Assert.Equal(100_000, Assert.Single(detail!.Invoices).Amount);
    }

    [Fact]
    public async Task Replays_a_manual_payment_with_the_same_key_instead_of_applying_it_twice()
    {
        var (created, _) = await NewBusiness();
        using var owner = await _api.OwnerClientAsync();
        var key = Guid.NewGuid().ToString();

        var first = await ManualPayment(owner, created.BusinessId, new ManualPaymentRequest(null, null), key);
        var second = await ManualPayment(owner, created.BusinessId, new ManualPaymentRequest(null, null), key);

        Assert.Equal(HttpStatusCode.OK, second.StatusCode);
        Assert.True(second.Headers.Contains(IdempotencyFilter.ReplayHeader));
        Assert.Single(await InvoicesOf(created.BusinessId));
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
    }

    [Fact]
    public async Task Refuses_a_second_manual_payment_with_a_new_key_when_a_month_is_already_paid_ahead()
    {
        var (created, _) = await NewBusiness();
        using var owner = await _api.OwnerClientAsync();
        await ManualPayment(owner, created.BusinessId, new ManualPaymentRequest(null, null));

        var response = await ManualPayment(owner, created.BusinessId, new ManualPaymentRequest(null, null));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Single(await InvoicesOf(created.BusinessId));
    }

    [Fact]
    public async Task Requires_an_idempotency_key_for_manual_payments()
    {
        var (created, _) = await NewBusiness();
        using var owner = await _api.OwnerClientAsync();

        var response = await owner.PostAsJsonAsync($"/api/platform/businesses/{created.BusinessId}/payments", new ManualPaymentRequest(null, null));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Forbids_business_staff_from_registering_manual_payments()
    {
        var (created, staff) = await NewBusiness();

        var response = await ManualPayment(staff, created.BusinessId, new ManualPaymentRequest(null, null));

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Answers_not_found_for_a_manual_payment_on_an_unknown_business()
    {
        using var owner = await _api.OwnerClientAsync();

        var response = await ManualPayment(owner, Guid.NewGuid(), new ManualPaymentRequest(null, null));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Flags_a_qr_paid_after_the_owner_registered_the_month_by_hand()
    {
        var (created, staff) = await NewBusiness();
        await Charge(staff);
        var reference = (await ChargesOf(created.BusinessId)).Single().Reference;
        using var owner = await _api.OwnerClientAsync();
        await ManualPayment(owner, created.BusinessId, new ManualPaymentRequest(null, null));
        var once = (await staff.GetFromJsonAsync<SubscriptionStatusResponse>("/api/subscription"))!.ValidUntil;

        _api.Factus.MarkPaid(reference);
        await RunJobs(created.BusinessId);

        var status = await staff.GetFromJsonAsync<SubscriptionStatusResponse>("/api/subscription");
        Assert.Equal(once, status!.ValidUntil);
        Assert.Single(await InvoicesOf(created.BusinessId));
        Assert.Contains(await EventsOf(created.BusinessId), e => e.Type == SubscriptionEventTypes.DuplicatePayment);
    }

    [Fact]
    public void Fails_without_platform_credentials()
    {
        var payments = new PlatformPayments(new ConfigurationBuilder().Build());

        var error = Assert.Throws<DomainException>(() => payments.Credentials());

        Assert.Equal("PLATFORM_PAYMENTS_NOT_CONFIGURED", error.Code);
    }

    [Theory]
    [InlineData("secret", true)]
    [InlineData("other", false)]
    [InlineData("", false)]
    public void Compares_the_webhook_key(string key, bool expected)
    {
        var settings = new Dictionary<string, string?> { ["Platform:Factus:WebhookKey"] = "secret" };
        var payments = new PlatformPayments(new ConfigurationBuilder().AddInMemoryCollection(settings).Build());

        Assert.Equal(expected, payments.IsWebhookKey(key));
    }

    [Fact]
    public void Rejects_every_webhook_key_when_none_is_configured()
    {
        Assert.False(new PlatformPayments(new ConfigurationBuilder().Build()).IsWebhookKey("anything"));
    }

    private static string NewUsername() => $"user.{Guid.NewGuid():N}"[..20];

    private async Task<(CreateBusinessResponse Created, HttpClient Staff)> NewBusiness()
    {
        var username = NewUsername();
        var created = await _api.CreateBusinessAsync(username, Password);
        return (created, await _api.SignedInAsync(username, Password));
    }

    private static async Task<SubscriptionChargeResponse> Charge(HttpClient staff)
    {
        var response = await staff.PostAsync("/api/subscription/charge", null);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<SubscriptionChargeResponse>())!;
    }

    private async Task<HttpStatusCode> Webhook(string reference) =>
        (await _api.CreateClient().PostAsJsonAsync(
            $"/api/webhooks/factus-platform?key={ApiFactory.PlatformWebhookKey}",
            new { data = new { reference_code = reference } })).StatusCode;

    private static Task<HttpResponseMessage> ManualPayment(
        HttpClient client, Guid businessId, ManualPaymentRequest request, string? key = null)
    {
        var message = new HttpRequestMessage(HttpMethod.Post, $"/api/platform/businesses/{businessId}/payments")
        {
            Content = JsonContent.Create(request)
        };
        message.Headers.Add(IdempotencyFilter.Header, key ?? Guid.NewGuid().ToString());
        return client.SendAsync(message);
    }

    private static async Task<string?> CodeOf(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>()).GetProperty("code").GetString();

    private async Task RunJobs(Guid businessId, string? onlyReference = null)
    {
        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var runner = _api.Services.GetRequiredService<JobRunner>();
        var jobs = await db.BackgroundJobs
            .Where(j => j.BusinessId == businessId && j.Type == SubscriptionBillingService.JobType && j.Status == JobStatus.Pending)
            .ToListAsync();
        foreach (var job in jobs.Where(j => onlyReference is null || IsFor(db, j, onlyReference)))
        {
            await runner.RunAsync(job, default);
            Assert.Equal(JobStatus.Succeeded, job.Status);
        }
    }

    private static bool IsFor(AppDbContext db, BackgroundJob job, string reference)
    {
        var charge = db.SubscriptionCharges.Single(c => c.Reference == reference);
        return job.Payload.Contains(charge.Id.ToString(), StringComparison.OrdinalIgnoreCase);
    }

    private async Task<List<SubscriptionCharge>> ChargesOf(Guid businessId) => await Query(db =>
        db.SubscriptionCharges.Where(c => c.BusinessId == businessId).OrderBy(c => c.CreatedAt).ThenBy(c => c.Reference).ToListAsync());

    private async Task<List<SubscriptionInvoice>> InvoicesOf(Guid businessId) => await Query(db =>
        db.SubscriptionInvoices.Where(i => i.BusinessId == businessId).ToListAsync());

    private async Task<List<SubscriptionEvent>> EventsOf(Guid businessId) => await Query(db =>
        db.SubscriptionEvents.Where(e => e.BusinessId == businessId).ToListAsync());

    private async Task<T> Query<T>(Func<AppDbContext, Task<T>> query)
    {
        using var scope = _api.Services.CreateScope();
        return await query(scope.ServiceProvider.GetRequiredService<AppDbContext>());
    }
}
