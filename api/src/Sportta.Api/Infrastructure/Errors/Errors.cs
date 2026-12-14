using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Sportta.Api.Infrastructure.Errors;

public class DomainException(string code, string message, int status = StatusCodes.Status400BadRequest) : Exception(message)
{
    public string Code { get; } = code;
    public int Status { get; } = status;
    public IReadOnlyDictionary<string, object?>? Extensions { get; init; }

    public static DomainException NotFound(string code, string message) =>
        new(code, message, StatusCodes.Status404NotFound);

    public static DomainException Conflict(string code, string message) =>
        new(code, message, StatusCodes.Status409Conflict);
}

public class ApiExceptionHandler(ILogger<ApiExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken token)
    {
        var error = Translate(exception);
        if (error.Status >= StatusCodes.Status500InternalServerError)
            logger.LogError(exception, "Unhandled error {ErrorCode}", error.Code);

        var problem = new ProblemDetails { Status = error.Status, Title = error.Message };
        problem.Extensions["code"] = error.Code;
        problem.Extensions["correlationId"] = context.TraceIdentifier;
        foreach (var extension in error.Extensions ?? new Dictionary<string, object?>())
            problem.Extensions[extension.Key] = extension.Value;
        context.Response.StatusCode = error.Status;
        await context.Response.WriteAsJsonAsync(problem, token);
        return true;
    }

    private static DomainException Translate(Exception exception) => exception switch
    {
        DomainException domain => domain,
        DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.ExclusionViolation } } =>
            DomainException.Conflict("TIME_CONFLICT", "El horario ya está ocupado."),
        DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } } =>
            DomainException.Conflict("DUPLICATE", "El registro ya existe."),
        DbUpdateConcurrencyException =>
            DomainException.Conflict("CONCURRENT_UPDATE", "Otro cambio ocurrió al mismo tiempo, intenta de nuevo."),
        _ => new DomainException("INTERNAL_ERROR", "Ocurrió un error inesperado.", StatusCodes.Status500InternalServerError)
    };
}
