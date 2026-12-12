namespace Sportta.Api.Models;

public class Business
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public required string Name { get; set; }
    public string TimeZone { get; set; } = "America/Bogota";
    public int MaxDaysAhead { get; set; } = 30;
    public int AgentCancellationHours { get; set; } = 2;
    public string? AgentTokenHash { get; set; }
    public string? AgentTokenPrefix { get; set; }
    public string? AgentWebhookUrl { get; set; }
    public string? AgentWebhookSecret { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class IdempotencyRecord
{
    public Guid Scope { get; set; }
    public required string Key { get; set; }
    public required string RequestHash { get; set; }
    public int? StatusCode { get; set; }
    public string? ResponseBody { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class BackgroundJob
{
    private const int BaseDelaySeconds = 5;
    private const int MaxDelaySeconds = 3600;

    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid? BusinessId { get; set; }
    public required string Type { get; set; }
    public required string Payload { get; set; }
    public JobStatus Status { get; set; } = JobStatus.Pending;
    public int Attempts { get; set; }
    public int MaxAttempts { get; set; } = 6;
    public DateTimeOffset RunAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? LockedUntil { get; set; }
    public string? LastError { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public void Succeed()
    {
        Status = JobStatus.Succeeded;
        LockedUntil = null;
        LastError = null;
    }

    public void Fail(string error, DateTimeOffset now)
    {
        LastError = error;
        LockedUntil = null;
        Status = Attempts >= MaxAttempts ? JobStatus.Dead : JobStatus.Pending;
        RunAt = now.AddSeconds(Math.Min(BaseDelaySeconds * Math.Pow(2, Attempts), MaxDelaySeconds));
    }
}
