using System.Data.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Sportta.Api.Data;

public class SlowQueryInterceptor(ILogger<SlowQueryInterceptor> logger) : DbCommandInterceptor
{
    private static readonly TimeSpan Budget = TimeSpan.FromMilliseconds(300);

    public override DbDataReader ReaderExecuted(DbCommand command, CommandExecutedEventData eventData, DbDataReader result)
    {
        Report(command, eventData);
        return result;
    }

    public override ValueTask<DbDataReader> ReaderExecutedAsync(
        DbCommand command, CommandExecutedEventData eventData, DbDataReader result, CancellationToken cancellationToken = default)
    {
        Report(command, eventData);
        return ValueTask.FromResult(result);
    }

    public override ValueTask<int> NonQueryExecutedAsync(
        DbCommand command, CommandExecutedEventData eventData, int result, CancellationToken cancellationToken = default)
    {
        Report(command, eventData);
        return ValueTask.FromResult(result);
    }

    private void Report(DbCommand command, CommandExecutedEventData eventData)
    {
        if (eventData.Duration > Budget)
            logger.LogWarning("Slow query {CommandId} took {ElapsedMs} ms: {Sql}",
                eventData.CommandId, (long)eventData.Duration.TotalMilliseconds, command.CommandText);
    }
}
