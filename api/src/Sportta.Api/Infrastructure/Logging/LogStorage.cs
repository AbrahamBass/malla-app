using System.Text.Json;
using MongoDB.Bson;
using MongoDB.Driver;

namespace Sportta.Api.Infrastructure.Logging;

public class LogOptions
{
    public string? MongoConnectionString { get; set; }
    public string MongoDatabase { get; set; } = "sportta_logs";
    public string Directory { get; set; } = "logs";
    public int MaxAttempts { get; set; } = 3;
    public int RetentionDays { get; set; } = 30;
    public TimeSpan RetryDelay { get; set; } = TimeSpan.FromMilliseconds(500);
}

public interface ILogSink
{
    Task WriteAsync(IReadOnlyList<LogEntry> entries, CancellationToken token);
}

public class MongoLogSink : ILogSink
{
    private static readonly TimeSpan ConnectionTimeout = TimeSpan.FromSeconds(3);
    private readonly IMongoCollection<BsonDocument> _collection;

    public MongoLogSink(LogOptions options)
    {
        var settings = MongoClientSettings.FromConnectionString(options.MongoConnectionString);
        settings.ServerSelectionTimeout = ConnectionTimeout;
        _collection = new MongoClient(settings).GetDatabase(options.MongoDatabase).GetCollection<BsonDocument>("logs");
    }

    public async Task WriteAsync(IReadOnlyList<LogEntry> entries, CancellationToken token)
    {
        try
        {
            await _collection.InsertManyAsync(entries.Select(ToDocument), new InsertManyOptions { IsOrdered = false }, token);
        }
        catch (MongoBulkWriteException<BsonDocument> exception) when (OnlyDuplicates(exception))
        {
            Console.Error.WriteLine("Some log entries were already stored.");
        }
    }

    private static bool OnlyDuplicates(MongoBulkWriteException<BsonDocument> exception) =>
        exception.WriteErrors.Count > 0 && exception.WriteErrors.All(e => e.Category == ServerErrorCategory.DuplicateKey);

    private static BsonDocument ToDocument(LogEntry entry) => new()
    {
        { "_id", entry.Id.ToString() },
        { "timestamp", entry.Timestamp.UtcDateTime },
        { "level", entry.Level },
        { "category", entry.Category },
        { "message", entry.Message },
        { "correlationId", Optional(entry.CorrelationId) },
        { "businessId", Optional(entry.BusinessId) },
        { "userId", Optional(entry.UserId) },
        { "exception", Optional(entry.Exception) }
    };

    private static BsonValue Optional(string? value) => value is null ? BsonNull.Value : new BsonString(value);
}

public class LogFiles(LogOptions options)
{
    private string PendingDirectory => Path.Combine(options.Directory, "pending");

    public Task AppendDailyAsync(IReadOnlyList<LogEntry> entries, CancellationToken token)
    {
        Directory.CreateDirectory(options.Directory);
        var path = Path.Combine(options.Directory, $"app-{DateTime.UtcNow:yyyy-MM-dd}.jsonl");
        return File.AppendAllLinesAsync(path, Serialize(entries), token);
    }

    public Task SavePendingAsync(IReadOnlyList<LogEntry> entries, CancellationToken token)
    {
        Directory.CreateDirectory(PendingDirectory);
        var path = Path.Combine(PendingDirectory, $"{Guid.CreateVersion7()}.jsonl");
        return File.WriteAllLinesAsync(path, Serialize(entries), token);
    }

    public void DeleteOlderThan(int days)
    {
        if (!Directory.Exists(options.Directory))
            return;
        var limit = DateTime.UtcNow.AddDays(-days);
        foreach (var path in Directory.GetFiles(options.Directory, "app-*.jsonl").Where(file => File.GetLastWriteTimeUtc(file) < limit))
            File.Delete(path);
    }

    public IReadOnlyList<string> PendingPaths(int limit) =>
        Directory.Exists(PendingDirectory)
            ? [.. Directory.GetFiles(PendingDirectory, "*.jsonl").Order().Take(limit)]
            : [];

    public async Task<IReadOnlyList<LogEntry>> ReadAsync(string path, CancellationToken token)
    {
        var lines = await File.ReadAllLinesAsync(path, token);
        return [.. lines.Where(line => line.Length > 0).Select(line => JsonSerializer.Deserialize<LogEntry>(line)!)];
    }

    private static IEnumerable<string> Serialize(IReadOnlyList<LogEntry> entries) =>
        entries.Select(entry => JsonSerializer.Serialize(entry));
}

public class LogDispatcher(LogFiles files, LogOptions options, ILogSink? sink = null)
{
    private const int ReplayLimit = 5;

    public async Task DispatchAsync(IReadOnlyList<LogEntry> entries, CancellationToken token)
    {
        await files.AppendDailyAsync(entries, token);
        if (sink is null)
            return;

        if (!await TrySendAsync(sink, entries, token))
        {
            await files.SavePendingAsync(entries, token);
            return;
        }

        await ReplayPendingAsync(sink, token);
    }

    private async Task ReplayPendingAsync(ILogSink target, CancellationToken token)
    {
        foreach (var path in files.PendingPaths(ReplayLimit))
        {
            if (!await TrySendAsync(target, await files.ReadAsync(path, token), token))
                return;
            File.Delete(path);
        }
    }

    private async Task<bool> TrySendAsync(ILogSink target, IReadOnlyList<LogEntry> entries, CancellationToken token)
    {
        for (var attempt = 1; attempt <= options.MaxAttempts; attempt++)
        {
            try
            {
                await target.WriteAsync(entries, token);
                return true;
            }
            catch (Exception exception) when (!token.IsCancellationRequested)
            {
                Console.Error.WriteLine($"Log store unavailable on attempt {attempt}: {exception.GetType().Name}");
                if (attempt < options.MaxAttempts)
                    await Task.Delay(options.RetryDelay * attempt, token);
            }
        }

        return false;
    }
}

public class LogShipper(LogQueue queue, LogDispatcher dispatcher, LogFiles files, LogOptions options) : BackgroundService
{
    private const int BatchSize = 100;
    private static readonly TimeSpan ShutdownLimit = TimeSpan.FromSeconds(5);

    protected override async Task ExecuteAsync(CancellationToken token)
    {
        TryCleanOldFiles();
        while (await queue.Reader.WaitToReadAsync(token))
            await TryDispatchAsync(NextBatch(), CancellationToken.None);
    }

    public override async Task StopAsync(CancellationToken cancellationToken)
    {
        await base.StopAsync(cancellationToken);
        using var limit = new CancellationTokenSource(ShutdownLimit);
        var remaining = NextBatch();
        while (remaining.Count > 0 && !limit.IsCancellationRequested)
        {
            await TryDispatchAsync(remaining, limit.Token);
            remaining = NextBatch();
        }
    }

    private void TryCleanOldFiles()
    {
        try
        {
            files.DeleteOlderThan(options.RetentionDays);
        }
        catch (IOException exception)
        {
            Console.Error.WriteLine($"Old log files could not be removed: {exception.GetType().Name}");
        }
    }

    private List<LogEntry> NextBatch()
    {
        var batch = new List<LogEntry>(BatchSize);
        while (batch.Count < BatchSize && queue.Reader.TryRead(out var entry))
            batch.Add(entry);
        return batch;
    }

    private async Task TryDispatchAsync(List<LogEntry> batch, CancellationToken token)
    {
        try
        {
            await dispatcher.DispatchAsync(batch, token);
        }
        catch (Exception exception)
        {
            Console.Error.WriteLine($"Logs could not be stored: {exception.GetType().Name}");
        }
    }
}

public static class LoggingSetup
{
    public static IServiceCollection AddPersistentLogging(this IServiceCollection services, IConfiguration configuration, string contentRoot)
    {
        var options = configuration.GetSection("Logs").Get<LogOptions>() ?? new LogOptions();
        options.Directory = Path.GetFullPath(options.Directory, contentRoot);
        services.AddSingleton(options);
        services.AddSingleton<LogQueue>();
        services.AddSingleton<LogFiles>();
        if (!string.IsNullOrWhiteSpace(options.MongoConnectionString))
            services.AddSingleton<ILogSink, MongoLogSink>();
        services.AddSingleton(provider => new LogDispatcher(
            provider.GetRequiredService<LogFiles>(), options, provider.GetService<ILogSink>()));
        services.AddSingleton<ILoggerProvider, QueueLoggerProvider>();
        services.AddHostedService<LogShipper>();
        return services;
    }
}
