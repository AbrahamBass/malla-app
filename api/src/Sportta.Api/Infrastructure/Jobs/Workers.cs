using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Infrastructure.Jobs;

public class JobWorker(IServiceScopeFactory scopes, JobRunner runner, ILogger<JobWorker> logger) : BackgroundService
{
    private const int BatchSize = 5;
    private static readonly TimeSpan IdleDelay = TimeSpan.FromSeconds(2);
    private static readonly TimeSpan Lease = TimeSpan.FromMinutes(10);

    protected override async Task ExecuteAsync(CancellationToken token)
    {
        while (!token.IsCancellationRequested)
        {
            if (await TryProcessBatchAsync(token) == 0)
                await Task.Delay(IdleDelay, token);
        }
    }

    private async Task<int> TryProcessBatchAsync(CancellationToken token)
    {
        try
        {
            return await ProcessBatchAsync(token);
        }
        catch (Exception exception) when (!token.IsCancellationRequested)
        {
            logger.LogError(exception, "Job batch failed");
            return 0;
        }
    }

    private async Task<int> ProcessBatchAsync(CancellationToken token)
    {
        await using var scope = scopes.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var jobs = await ClaimAsync(db, token);
        foreach (var job in jobs)
        {
            await runner.RunAsync(job, token);
            db.BackgroundJobs.Update(job);
            await db.SaveChangesAsync(token);
        }

        return jobs.Count;
    }

    private static Task<List<BackgroundJob>> ClaimAsync(AppDbContext db, CancellationToken token)
    {
        var now = DateTimeOffset.UtcNow;
        var lockedUntil = now.Add(Lease);
        return db.BackgroundJobs.FromSql($"""
            UPDATE background_jobs
            SET status = 'Running', attempts = attempts + 1, locked_until = {lockedUntil}
            WHERE id IN (
                SELECT id FROM background_jobs
                WHERE (status = 'Pending' AND run_at <= {now}) OR (status = 'Running' AND locked_until < {now})
                ORDER BY run_at
                LIMIT {BatchSize}
                FOR UPDATE SKIP LOCKED)
            RETURNING *
            """).AsNoTracking().ToListAsync(token);
    }
}

public class CleanupWorker(IServiceScopeFactory scopes, ILogger<CleanupWorker> logger) : BackgroundService
{
    private static readonly TimeSpan Interval = TimeSpan.FromHours(1);
    private static readonly TimeSpan IdempotencyRetention = TimeSpan.FromHours(24);
    private static readonly TimeSpan JobRetention = TimeSpan.FromDays(7);

    protected override async Task ExecuteAsync(CancellationToken token)
    {
        using var timer = new PeriodicTimer(Interval);
        while (await timer.WaitForNextTickAsync(token))
            await TryCleanAsync(token);
    }

    private async Task TryCleanAsync(CancellationToken token)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var keyLimit = DateTimeOffset.UtcNow - IdempotencyRetention;
            var jobLimit = DateTimeOffset.UtcNow - JobRetention;
            await db.IdempotencyRecords.Where(r => r.CreatedAt < keyLimit).ExecuteDeleteAsync(token);
            await db.BackgroundJobs.Where(j => j.Status == JobStatus.Succeeded && j.CreatedAt < jobLimit).ExecuteDeleteAsync(token);
        }
        catch (Exception exception) when (!token.IsCancellationRequested)
        {
            logger.LogError(exception, "Cleanup failed");
        }
    }
}

public static class JobsSetup
{
    public static IServiceCollection AddBackgroundJobs(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddScoped<IJobQueue, JobQueue>();
        services.AddSingleton<JobRunner>();
        if (!configuration.GetValue("Jobs:Enabled", true))
            return services;
        services.AddHostedService<JobWorker>();
        services.AddHostedService<CleanupWorker>();
        return services;
    }
}
