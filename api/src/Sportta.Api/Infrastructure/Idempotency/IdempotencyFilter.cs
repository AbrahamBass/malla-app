using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc.Infrastructure;
using Microsoft.Extensions.Options;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;

namespace Sportta.Api.Infrastructure.Idempotency;

public sealed class IdempotentAttribute() : ServiceFilterAttribute(typeof(IdempotencyFilter));

public class IdempotencyFilter(IIdempotencyStore store, ITenantContext tenant, IOptions<JsonOptions> json) : IAsyncActionFilter
{
    public const string Header = "Idempotency-Key";
    public const string ReplayHeader = "Idempotency-Replayed";
    private const int MaxKeyLength = 100;

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var key = ReadKey(context.HttpContext.Request);
        var scope = tenant.BusinessId ?? Guid.Empty;
        var hash = Hash(context);
        var previous = await store.TryReserveAsync(scope, key, hash, context.HttpContext.RequestAborted);
        if (previous is not null)
        {
            context.Result = Replay(previous, hash, context.HttpContext.Response);
            return;
        }

        var executed = await next();
        if (executed.Exception is null && executed.Result is IStatusCodeActionResult { StatusCode: null or < 500 } result)
        {
            var body = (executed.Result as ObjectResult)?.Value;
            await store.CompleteAsync(scope, key, result.StatusCode ?? StatusCodes.Status200OK, Serialize(body));
            return;
        }

        await store.ReleaseAsync(scope, key);
    }

    private static string ReadKey(HttpRequest request)
    {
        var key = request.Headers[Header].ToString();
        if (key.Length is 0 or > MaxKeyLength)
            throw new DomainException("IDEMPOTENCY_KEY_REQUIRED", $"El encabezado {Header} es obligatorio.");
        return key;
    }

    private static ContentResult Replay(IdempotencyRecord record, string hash, HttpResponse response)
    {
        if (record.RequestHash != hash)
            throw new DomainException("IDEMPOTENCY_KEY_REUSED", "La llave ya se usó con otra solicitud.", StatusCodes.Status422UnprocessableEntity);
        if (record.StatusCode is not { } status)
            throw DomainException.Conflict("REQUEST_IN_PROGRESS", "La solicitud ya se está procesando.");
        response.Headers[ReplayHeader] = "true";
        return new ContentResult { StatusCode = status, Content = record.ResponseBody, ContentType = "application/json" };
    }

    private string Hash(ActionExecutingContext context)
    {
        var request = context.HttpContext.Request;
        var arguments = context.ActionArguments
            .Where(argument => argument.Value is not CancellationToken)
            .OrderBy(argument => argument.Key)
            .ToDictionary(argument => argument.Key, argument => argument.Value);
        var source = $"{request.Method} {request.Path} {Serialize(arguments)}";
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(source)));
    }

    private string? Serialize(object? value) =>
        value is null ? null : JsonSerializer.Serialize(value, json.Value.JsonSerializerOptions);
}
