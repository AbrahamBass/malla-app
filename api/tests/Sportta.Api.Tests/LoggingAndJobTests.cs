using Sportta.Api.Infrastructure.Logging;
using Sportta.Api.Models;

namespace Sportta.Api.Tests;

public class LoggingAndJobTests
{
    private readonly LogOptions _options = new()
    {
        Directory = Directory.CreateTempSubdirectory("sportta-dispatch").FullName,
        RetryDelay = TimeSpan.Zero
    };

    [Theory]
    [InlineData("contact ana@example.com now", "ana@example.com")]
    [InlineData("phone 3001234567 failed", "3001234567")]
    [InlineData("Authorization: Bearer abc.def-123", "abc.def-123")]
    [InlineData("GET /hook?key=s3cr3t&x=1", "s3cr3t")]
    [InlineData("Password=hunter2;Host=db", "hunter2")]
    [InlineData("agent spk_Ab12-cd_34 rejected", "spk_Ab12-cd_34")]
    public void Removes_sensitive_values(string text, string secret) =>
        Assert.DoesNotContain(secret, SensitiveData.Redact(text));

    [Fact]
    public void Keeps_identifiers_readable()
    {
        var text = "booking 019a1b2c-3d4e-7f80-9123-456789012345 confirmed";

        Assert.Equal(text, SensitiveData.Redact(text));
    }

    [Fact]
    public async Task Saves_entries_to_disk_after_retrying_an_unavailable_store()
    {
        var sink = new FakeSink { IsDown = true };
        var files = new LogFiles(_options);

        await new LogDispatcher(files, _options, sink).DispatchAsync([Entry()], default);

        Assert.Equal(_options.MaxAttempts, sink.Attempts);
        Assert.Single(files.PendingPaths(10));
    }

    [Fact]
    public async Task Replays_pending_files_when_the_store_returns()
    {
        var sink = new FakeSink { IsDown = true };
        var files = new LogFiles(_options);
        var dispatcher = new LogDispatcher(files, _options, sink);
        await dispatcher.DispatchAsync([Entry()], default);
        sink.IsDown = false;

        await dispatcher.DispatchAsync([Entry()], default);

        Assert.Equal(2, sink.Stored.Count);
        Assert.Empty(files.PendingPaths(10));
    }

    [Fact]
    public async Task Writes_a_daily_file_without_a_log_database()
    {
        await new LogDispatcher(new LogFiles(_options), _options).DispatchAsync([Entry()], default);

        Assert.Single(Directory.GetFiles(_options.Directory, "app-*.jsonl"));
    }

    [Fact]
    public async Task Writes_the_daily_file_even_when_the_store_is_up()
    {
        var sink = new FakeSink();
        var files = new LogFiles(_options);

        await new LogDispatcher(files, _options, sink).DispatchAsync([Entry()], default);

        Assert.Single(sink.Stored);
        Assert.Single(Directory.GetFiles(_options.Directory, "app-*.jsonl"));
    }

    [Fact]
    public async Task Keeps_the_user_of_an_entry_through_a_pending_file()
    {
        var sink = new FakeSink { IsDown = true };
        var files = new LogFiles(_options);
        var entry = Entry() with { UserId = "user-1" };

        await new LogDispatcher(files, _options, sink).DispatchAsync([entry], default);
        var stored = await files.ReadAsync(files.PendingPaths(1).Single(), default);

        Assert.Equal("user-1", stored.Single().UserId);
    }

    [Fact]
    public void Removes_daily_files_older_than_the_retention_period()
    {
        var files = new LogFiles(_options);
        var old = Path.Combine(_options.Directory, "app-2020-01-01.jsonl");
        var recent = Path.Combine(_options.Directory, "app-2099-01-01.jsonl");
        File.WriteAllText(old, "");
        File.WriteAllText(recent, "");
        File.SetLastWriteTimeUtc(old, DateTime.UtcNow.AddDays(-40));

        files.DeleteOlderThan(30);

        Assert.False(File.Exists(old));
        Assert.True(File.Exists(recent));
    }

    [Theory]
    [InlineData(1, JobStatus.Pending)]
    [InlineData(6, JobStatus.Dead)]
    public void Retries_a_failed_job_until_the_attempt_limit(int attempts, JobStatus expected)
    {
        var now = DateTimeOffset.UnixEpoch;
        var job = new BackgroundJob { Type = "test", Payload = "{}", Attempts = attempts };

        job.Fail("boom", now);

        Assert.Equal(expected, job.Status);
        Assert.True(job.RunAt > now);
    }

    private static LogEntry Entry() =>
        new(Guid.CreateVersion7(), DateTimeOffset.UtcNow, "Information", "test", "message", null, null, null);

    private sealed class FakeSink : ILogSink
    {
        public bool IsDown { get; set; }
        public int Attempts { get; private set; }
        public List<LogEntry> Stored { get; } = [];

        public Task WriteAsync(IReadOnlyList<LogEntry> entries, CancellationToken token)
        {
            Attempts++;
            if (IsDown)
                throw new TimeoutException();
            Stored.AddRange(entries);
            return Task.CompletedTask;
        }
    }
}
