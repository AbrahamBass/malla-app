using System.Threading.RateLimiting;

namespace Sportta.Api.Infrastructure;

public static class PublicRateLimit
{
    public const string Policy = "public";
    private const int DefaultRequestsPerMinute = 120;

    public static IServiceCollection AddPublicRateLimit(this IServiceCollection services) =>
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddPolicy(Policy, context => RateLimitPartition.GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = context.RequestServices.GetRequiredService<IConfiguration>()
                        .GetValue("Public:RequestsPerMinute", DefaultRequestsPerMinute),
                    Window = TimeSpan.FromMinutes(1)
                }));
        });
}
