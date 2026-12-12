using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure;
using Sportta.Api.Infrastructure.Notifications;
using Sportta.Api.Infrastructure.Payments;
using Sportta.Api.Infrastructure.Storage;

namespace Sportta.Api.Tests;

public class ApiFactory : WebApplicationFactory<Program>
{
    public const string PlatformKey = "testing-platform-key";
    private const string Key = "testing-only-signing-key-with-32-characters";
    private readonly string _database = Guid.NewGuid().ToString();
    private readonly string _logs = Directory.CreateTempSubdirectory("sportta-logs").FullName;

    public FakeFactus Factus { get; } = new();
    public FakeAgentWebhook Webhook { get; } = new();
    public FakePhotoStorage Photos { get; } = new();

    protected virtual bool RunsJobs => false;

    protected virtual void ConfigureDatabase(IServiceCollection services) =>
        services.AddDbContext<AppDbContext>((provider, options) =>
            options.UseInMemoryDatabase(_database).AddInterceptors(provider.GetRequiredService<AuditInterceptor>()));

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("Database:MigrateOnStartup", RunsJobs ? "true" : "false");
        builder.UseSetting("Jwt:Key", Key);
        builder.UseSetting("Platform:SignupKey", PlatformKey);
        builder.UseSetting("Auth:AttemptsPerMinute", "1000");
        builder.UseSetting("Jobs:Enabled", RunsJobs ? "true" : "false");
        builder.UseSetting("Logs:Directory", _logs);
        builder.UseSetting("Secrets:EncryptionKey", Convert.ToBase64String(new byte[32]));
        builder.UseSetting("App:PublicUrl", "https://api.test");
        builder.ConfigureServices(services =>
        {
            services.RemoveAll(typeof(DbContextOptions<AppDbContext>));
            services.RemoveAll(typeof(IDbContextOptionsConfiguration<AppDbContext>));
            ConfigureDatabase(services);
            services.RemoveAll<IFactusPayClient>();
            services.AddSingleton<IFactusPayClient>(Factus);
            services.RemoveAll<IAgentWebhookClient>();
            services.AddSingleton<IAgentWebhookClient>(Webhook);
            services.RemoveAll<IPhotoStorage>();
            services.AddSingleton<IPhotoStorage>(Photos);
        });
    }

    public HttpClient ClientFor(Guid businessId, string role = "Admin")
    {
        var client = CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", Token(businessId, role));
        return client;
    }

    private static string Token(Guid businessId, string role) =>
        new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = "sportta",
            Audience = "sportta-web",
            Expires = DateTime.UtcNow.AddMinutes(5),
            Subject = new ClaimsIdentity([new Claim(AppClaims.BusinessId, businessId.ToString()), new Claim(AppClaims.Role, role)]),
            SigningCredentials = new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(Key)), SecurityAlgorithms.HmacSha256)
        });
}
