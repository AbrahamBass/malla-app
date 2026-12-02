using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Infrastructure.Idempotency;

public interface IIdempotencyStore
{
    Task<IdempotencyRecord?> TryReserveAsync(Guid scope, string key, string requestHash, CancellationToken token);
    Task CompleteAsync(Guid scope, string key, int statusCode, string? body);
    Task ReleaseAsync(Guid scope, string key);
}

public class IdempotencyStore(IServiceScopeFactory scopes, TimeProvider clock) : IIdempotencyStore
{
    private static readonly TimeSpan AbandonedAfter = TimeSpan.FromMinutes(2);

    public async Task<IdempotencyRecord?> TryReserveAsync(Guid scope, string key, string requestHash, CancellationToken token)
    {
        await using var services = scopes.CreateAsyncScope();
        var db = Context(services);
        var existing = await db.IdempotencyRecords.FindAsync([scope, key], token);
        if (existing is not null && !IsAbandoned(existing))
            return existing;

        if (existing is not null)
            await RemoveAsync(db, existing);

        db.IdempotencyRecords.Add(new IdempotencyRecord { Scope = scope, Key = key, RequestHash = requestHash, CreatedAt = clock.GetUtcNow() });
        try
        {
            await db.SaveChangesAsync(token);
            return null;
        }
        catch (DbUpdateException)
        {
            db.ChangeTracker.Clear();
            return await db.IdempotencyRecords.FindAsync([scope, key], token)
                ?? throw new InvalidOperationException("Idempotency key could not be reserved.");
        }
    }

    public async Task CompleteAsync(Guid scope, string key, int statusCode, string? body)
    {
        await using var services = scopes.CreateAsyncScope();
        var db = Context(services);
        var record = await db.IdempotencyRecords.FindAsync(scope, key);
        if (record is null)
            return;
        record.StatusCode = statusCode;
        record.ResponseBody = body;
        await db.SaveChangesAsync();
    }

    public async Task ReleaseAsync(Guid scope, string key)
    {
        await using var services = scopes.CreateAsyncScope();
        var db = Context(services);
        var record = await db.IdempotencyRecords.FindAsync(scope, key);
        if (record is not null)
            await RemoveAsync(db, record);
    }

    private static AppDbContext Context(AsyncServiceScope scope) =>
        scope.ServiceProvider.GetRequiredService<AppDbContext>();

    private static Task RemoveAsync(AppDbContext db, IdempotencyRecord record)
    {
        db.IdempotencyRecords.Remove(record);
        return db.SaveChangesAsync();
    }

    private bool IsAbandoned(IdempotencyRecord record) =>
        record.StatusCode is null && clock.GetUtcNow() - record.CreatedAt > AbandonedAfter;
}
