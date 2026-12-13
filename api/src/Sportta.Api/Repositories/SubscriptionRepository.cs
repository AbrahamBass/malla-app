using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface ISubscriptionRepository
{
    Task<Subscription?> FindAsync(Guid businessId, CancellationToken token);
    Task<Subscription?> FindForUpdateAsync(Guid businessId, CancellationToken token);
    Task<SubscriptionInvoice?> PendingInvoiceAsync(Guid businessId, CancellationToken token);
    Task<SubscriptionInvoice?> FindInvoiceAsync(Guid invoiceId, CancellationToken token);
    Task<int> LastSequenceAsync(Guid businessId, CancellationToken token);
    Task<List<SubscriptionInvoice>> InvoicesAsync(Guid businessId, int limit, CancellationToken token);
    Task<SubscriptionCharge?> LiveChargeAsync(Guid invoiceId, DateTimeOffset now, CancellationToken token);
    Task<SubscriptionCharge?> FindChargeAsync(Guid chargeId, CancellationToken token);
    Task<SubscriptionCharge?> FindChargeByReferenceAsync(string reference, CancellationToken token);
    Task<int> ChargeCountAsync(Guid invoiceId, CancellationToken token);
    void Add(Subscription subscription);
    void Add(SubscriptionInvoice invoice);
    void Add(SubscriptionCharge charge);
    void Record(SubscriptionEvent entry);
    Task SaveAsync(CancellationToken token);
}

public class SubscriptionRepository(AppDbContext db) : ISubscriptionRepository
{
    public Task<Subscription?> FindAsync(Guid businessId, CancellationToken token) =>
        db.Subscriptions.AsNoTracking().FirstOrDefaultAsync(s => s.BusinessId == businessId, token);

    public Task<Subscription?> FindForUpdateAsync(Guid businessId, CancellationToken token) =>
        db.Subscriptions.FirstOrDefaultAsync(s => s.BusinessId == businessId, token);

    public Task<SubscriptionInvoice?> PendingInvoiceAsync(Guid businessId, CancellationToken token) =>
        db.SubscriptionInvoices.FirstOrDefaultAsync(i => i.BusinessId == businessId && i.Status == InvoiceStatus.Pending, token);

    public Task<SubscriptionInvoice?> FindInvoiceAsync(Guid invoiceId, CancellationToken token) =>
        db.SubscriptionInvoices.FirstOrDefaultAsync(i => i.Id == invoiceId, token);

    public async Task<int> LastSequenceAsync(Guid businessId, CancellationToken token) =>
        await db.SubscriptionInvoices.Where(i => i.BusinessId == businessId).MaxAsync(i => (int?)i.Sequence, token) ?? 0;

    public Task<List<SubscriptionInvoice>> InvoicesAsync(Guid businessId, int limit, CancellationToken token) =>
        db.SubscriptionInvoices.AsNoTracking().Where(i => i.BusinessId == businessId)
            .OrderByDescending(i => i.Sequence).Take(limit).ToListAsync(token);

    public Task<SubscriptionCharge?> LiveChargeAsync(Guid invoiceId, DateTimeOffset now, CancellationToken token) =>
        db.SubscriptionCharges.Where(c => c.InvoiceId == invoiceId && c.Status == ChargeStatus.Pending && c.ExpiresAt > now && c.Qr != null)
            .OrderByDescending(c => c.CreatedAt).FirstOrDefaultAsync(token);

    public Task<SubscriptionCharge?> FindChargeAsync(Guid chargeId, CancellationToken token) =>
        db.SubscriptionCharges.FirstOrDefaultAsync(c => c.Id == chargeId, token);

    public Task<SubscriptionCharge?> FindChargeByReferenceAsync(string reference, CancellationToken token) =>
        db.SubscriptionCharges.AsNoTracking().FirstOrDefaultAsync(c => c.Reference == reference, token);

    public Task<int> ChargeCountAsync(Guid invoiceId, CancellationToken token) =>
        db.SubscriptionCharges.CountAsync(c => c.InvoiceId == invoiceId, token);

    public void Add(Subscription subscription) => db.Subscriptions.Add(subscription);

    public void Add(SubscriptionInvoice invoice) => db.SubscriptionInvoices.Add(invoice);

    public void Add(SubscriptionCharge charge) => db.SubscriptionCharges.Add(charge);

    public void Record(SubscriptionEvent entry) => db.SubscriptionEvents.Add(entry);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}
