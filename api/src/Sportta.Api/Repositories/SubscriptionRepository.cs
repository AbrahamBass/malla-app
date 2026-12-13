using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface ISubscriptionRepository
{
    Task<Subscription?> FindAsync(Guid businessId, CancellationToken token);
    Task<Subscription?> FindForUpdateAsync(Guid businessId, CancellationToken token);
    void Add(Subscription subscription);
    void Record(SubscriptionEvent entry);
    Task SaveAsync(CancellationToken token);
}

public class SubscriptionRepository(AppDbContext db) : ISubscriptionRepository
{
    public Task<Subscription?> FindAsync(Guid businessId, CancellationToken token) =>
        db.Subscriptions.AsNoTracking().FirstOrDefaultAsync(s => s.BusinessId == businessId, token);

    public Task<Subscription?> FindForUpdateAsync(Guid businessId, CancellationToken token) =>
        db.Subscriptions.FirstOrDefaultAsync(s => s.BusinessId == businessId, token);

    public void Add(Subscription subscription) => db.Subscriptions.Add(subscription);

    public void Record(SubscriptionEvent entry) => db.SubscriptionEvents.Add(entry);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}
