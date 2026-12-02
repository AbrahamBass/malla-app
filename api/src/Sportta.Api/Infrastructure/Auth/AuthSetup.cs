using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;

namespace Sportta.Api.Infrastructure
{
    public static class AppClaims
    {
        public const string BusinessId = "business_id";
        public const string Role = "role";
    }
}

namespace Sportta.Api.Infrastructure.Auth
{
    public static class AuthSetup
    {
        private const int MinKeyLength = 32;

        public static IServiceCollection AddJwtAuth(this IServiceCollection services)
        {
            services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer();
            services.AddOptions<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme)
                .Configure<IConfiguration>(Configure);
            services.AddAuthorizationBuilder()
                .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());
            return services;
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
        }

        private static SymmetricSecurityKey SigningKey(IConfiguration configuration)
        {
            var key = configuration["Jwt:Key"];
            if (key is null || key.Length < MinKeyLength)
                throw new InvalidOperationException($"Jwt:Key must have at least {MinKeyLength} characters.");
            return new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key));
        }
    }
}
