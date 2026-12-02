using System.Text.Json;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Logging;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;

namespace Sportta.Api.Infrastructure.Jobs;

public interface IJobHandler
{
    string Type { get; }
    Task HandleAsync(string payload, CancellationToken token);
}

public interface IJobQueue
{
    void Enqueue<T>(string type, T payload, TimeSpan delay, int maxAttempts);
}

public class JobQueue(AppDbContext db, ITenantContext tenant) : IJobQueue
{
    public void Enqueue<T>(string type, T payload, TimeSpan delay, int maxAttempts) =>
        db.BackgroundJobs.Add(new BackgroundJob
        {
            BusinessId = tenant.BusinessId,
            Type = type,
            Payload = JsonSerializer.Serialize(payload),
            RunAt = DateTimeOffset.UtcNow.Add(delay),
            MaxAttempts = maxAttempts
        });
}

public class JobRunner(IServiceScopeFactory scopes, TimeProvider clock, ILogger<JobRunner> logger)
{
    private const int MaxErrorLength = 1000;
    private static readonly TimeSpan HandlerTimeout = TimeSpan.FromSeconds(60);

    public async Task RunAsync(BackgroundJob job, CancellationToken token)
    {
        try
        {
            await ExecuteAsync(job, token);
            job.Succeed();
        }
        catch (Exception exception) when (!token.IsCancellationRequested)
        {
            job.Fail(Describe(exception), clock.GetUtcNow());
            logger.LogError(exception, "Job {JobId} {JobType} failed on attempt {Attempt} with status {Status}",
                job.Id, job.Type, job.Attempts, job.Status);
        }
    }

    private async Task ExecuteAsync(BackgroundJob job, CancellationToken token)
    {
        await using var scope = scopes.CreateAsyncScope();
        if (job.BusinessId is { } businessId)
            scope.ServiceProvider.GetRequiredService<ITenantContext>().Use(businessId);
        var handler = scope.ServiceProvider.GetServices<IJobHandler>().SingleOrDefault(h => h.Type == job.Type)
            ?? throw new InvalidOperationException($"No handler for job type {job.Type}.");
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(token);
        timeout.CancelAfter(HandlerTimeout);
        await handler.HandleAsync(job.Payload, timeout.Token);
    }

    private static string Describe(Exception exception)
    {
        var text = SensitiveData.Redact($"{exception.GetType().Name}: {exception.Message}");
        return text.Length <= MaxErrorLength ? text : text[..MaxErrorLength];
    }
}
