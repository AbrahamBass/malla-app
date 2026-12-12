using System.Diagnostics;
using System.Text.RegularExpressions;
using System.Threading.Channels;

namespace Sportta.Api.Infrastructure.Logging;

public record LogEntry(
    Guid Id,
    DateTimeOffset Timestamp,
    string Level,
    string Category,
    string Message,
    string? CorrelationId,
    string? BusinessId,
    string? Exception,
    string? UserId = null);

public static partial class SensitiveData
{
    private const string Mask = "[redacted]";

    public static string Redact(string text)
    {
        text = Bearer().Replace(text, $"Bearer {Mask}");
        text = Jwt().Replace(text, Mask);
        text = SecretPair().Replace(text, $"$1{Mask}");
        text = Email().Replace(text, Mask);
        text = AgentToken().Replace(text, Mask);
        return LongNumber().Replace(text, Mask);
    }

    [GeneratedRegex("""((?:password|pwd|token|secret|key|apikey|authorization)["']?\s*[=:]\s*["']?)(?!Bearer)[^\s&;,"'}]+""", RegexOptions.IgnoreCase)]
    private static partial Regex SecretPair();

    [GeneratedRegex("spk_[A-Za-z0-9_-]+")]
    private static partial Regex AgentToken();

    [GeneratedRegex(@"Bearer\s+[A-Za-z0-9._\-]+", RegexOptions.IgnoreCase)]
    private static partial Regex Bearer();

    [GeneratedRegex(@"eyJ[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+")]
    private static partial Regex Jwt();

    [GeneratedRegex(@"[\w.+\-]+@[\w\-]+\.[\w.\-]+")]
    private static partial Regex Email();

    [GeneratedRegex(@"(?<![\w\-.])\+?\d{7,15}(?![\w\-])")]
    private static partial Regex LongNumber();
}

public class LogQueue
{
    private const int Capacity = 10_000;

    private readonly Channel<LogEntry> _channel = Channel.CreateBounded<LogEntry>(
        new BoundedChannelOptions(Capacity) { FullMode = BoundedChannelFullMode.DropOldest });

    public ChannelReader<LogEntry> Reader => _channel.Reader;

    public void Add(LogEntry entry) => _channel.Writer.TryWrite(entry);
}

[ProviderAlias("Queue")]
public sealed class QueueLoggerProvider(LogQueue queue, IHttpContextAccessor accessor) : ILoggerProvider
{
    public ILogger CreateLogger(string categoryName) => new QueueLogger(categoryName, queue, accessor);

    public void Dispose()
    {
    }

    private sealed class QueueLogger(string category, LogQueue queue, IHttpContextAccessor accessor) : ILogger
    {
        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => logLevel != LogLevel.None;

        public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter)
        {
            if (!IsEnabled(logLevel))
                return;
            var context = accessor.HttpContext;
            queue.Add(new LogEntry(
                Guid.CreateVersion7(),
                DateTimeOffset.UtcNow,
                logLevel.ToString(),
                category,
                SensitiveData.Redact(formatter(state, exception)),
                context?.TraceIdentifier,
                context?.User.FindFirst(AppClaims.BusinessId)?.Value,
                exception is null ? null : SensitiveData.Redact(exception.ToString()),
                context?.User.FindFirst(AppClaims.Subject)?.Value));
        }
    }
}

public partial class RequestLogging(RequestDelegate next, ILogger<RequestLogging> logger)
{
    public const string Header = "X-Correlation-Id";

    public async Task InvokeAsync(HttpContext context)
    {
        var received = context.Request.Headers[Header].ToString();
        context.TraceIdentifier = ValidId().IsMatch(received) ? received : Guid.CreateVersion7().ToString("N");
        context.Response.Headers[Header] = context.TraceIdentifier;
        var route = (context.GetEndpoint() as RouteEndpoint)?.RoutePattern.RawText ?? "unmatched";
        var watch = Stopwatch.StartNew();
        await next(context);
        logger.LogInformation("HTTP {Method} {Route} responded {StatusCode} in {ElapsedMs} ms",
            context.Request.Method, route, context.Response.StatusCode, watch.ElapsedMilliseconds);
    }

    [GeneratedRegex("^[A-Za-z0-9-]{8,64}$")]
    private static partial Regex ValidId();
}
