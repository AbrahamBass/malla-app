using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;
using Sportta.Api.Infrastructure.Subscriptions;
using Sportta.Api.Repositories;

namespace Sportta.Api.Infrastructure
{
    public static class AppClaims
    {
        public const string Subject = "sub";
        public const string BusinessId = "business_id";
        public const string Role = "role";
        public const string PlatformRole = "Platform";
    }
}

namespace Sportta.Api.Infrastructure.Auth
{
    public static class AuthSetup
    {
        public const string RateLimit = "auth";
        private const int MinKeyLength = 32;
        private const int DefaultAttemptsPerMinute = 10;

        public static IServiceCollection AddAppAuth(this IServiceCollection services)
        {
            services.AddSingleton<Passwords>();
            services.AddSingleton<AccessTokens>();
            services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
                .AddJwtBearer()
                .AddScheme<AuthenticationSchemeOptions, AgentAuthentication>(AgentAuthentication.SchemeName, null);
            services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
                .Configure<IConfiguration>(Configure);
            services.AddAuthorizationBuilder()
                .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build())
                .AddPolicy(AgentAuthentication.Policy, policy => policy
                    .AddAuthenticationSchemes(AgentAuthentication.SchemeName)
                    .RequireAuthenticatedUser());
            return services.AddAuthRateLimit();
        }

        public static SymmetricSecurityKey SigningKey(IConfiguration configuration)
        {
            var key = configuration["Jwt:Key"];
            if (key is null || key.Length < MinKeyLength)
                throw new InvalidOperationException($"Jwt:Key must have at least {MinKeyLength} characters.");
            return new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key));
        }

        private static IServiceCollection AddAuthRateLimit(this IServiceCollection services) =>
            services.AddRateLimiter(options =>
            {
                options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
                options.AddPolicy(RateLimit, context => RateLimitPartition.GetFixedWindowLimiter(
                    context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = context.RequestServices.GetRequiredService<IConfiguration>()
                            .GetValue("Auth:AttemptsPerMinute", DefaultAttemptsPerMinute),
                        Window = TimeSpan.FromMinutes(1)
                    }));
            });

        private static async Task RejectRemovedEmployees(TokenValidatedContext context)
        {
            if (!Guid.TryParse(context.Principal?.FindFirst(AppClaims.Subject)?.Value, out var id))
                return;
            var employees = context.HttpContext.RequestServices.GetRequiredService<IEmployeeRepository>();
            var standing = await employees.StandingAsync(id, context.HttpContext.RequestAborted);
            if (standing is { IsActive: false })
                context.Fail("The employee no longer has access.");
            else if (standing is { MustChangePassword: true })
                context.HttpContext.Items[SubscriptionGateMiddleware.MustChangePasswordItem] = true;
        }

        private static void Configure(JwtBearerOptions options, IConfiguration configuration)
        {
            options.MapInboundClaims = false;
            options.TokenValidationParameters = new TokenValidationParameters
            {
                RoleClaimType = AppClaims.Role,
                ValidIssuer = configuration["Jwt:Issuer"],
                ValidAudience = configuration["Jwt:Audience"],
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = SigningKey(configuration)
            };
            options.Events = new JwtBearerEvents { OnTokenValidated = RejectRemovedEmployees };
        }
    }
}
