using System.Net.Http.Headers;
using System.Net.Http.Json;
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
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure;
using Sportta.Api.Models;
using Sportta.Api.Infrastructure.Images;
using Sportta.Api.Infrastructure.Notifications;
using Sportta.Api.Infrastructure.Payments;

namespace Sportta.Api.Tests;

public class ApiFactory : WebApplicationFactory<Program>
{
    public const string OwnerUsername = "platform-owner";
    public const string OwnerPassword = "owner-test-password";
    public const string PlatformWebhookKey = "platform-webhook-key";
    private const string Key = "testing-only-signing-key-with-32-characters";
    private readonly string _database = Guid.NewGuid().ToString();
    private readonly string _logs = Directory.CreateTempSubdirectory("sportta-logs").FullName;

    public FakeFactus Factus { get; } = new();
    public TestClock Clock { get; } = new();
    public FakeImageStore Images { get; } = new();
    public FakeAgentWebhook Webhook { get; } = new();

    protected virtual bool RunsJobs => false;

    protected virtual void ConfigureDatabase(IServiceCollection services) =>
        services.AddDbContext<AppDbContext>((provider, options) =>
            options.UseInMemoryDatabase(_database).AddInterceptors(provider.GetRequiredService<AuditInterceptor>()));

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("Database:MigrateOnStartup", RunsJobs ? "true" : "false");
        builder.UseSetting("Jwt:Key", Key);
        builder.UseSetting("Platform:Owner:Username", OwnerUsername);
        builder.UseSetting("Platform:Owner:Password", OwnerPassword);
        builder.UseSetting("Auth:AttemptsPerMinute", "1000");
        builder.UseSetting("Public:CacheSeconds", "0");
        builder.UseSetting("Public:RequestsPerMinute", "100000");
        builder.UseSetting("Platform:Factus:Email", "platform@example.com");
        builder.UseSetting("Platform:Factus:Password", "platform-secret");
        builder.UseSetting("Platform:Factus:WebhookKey", PlatformWebhookKey);
        builder.UseSetting("Jobs:Enabled", RunsJobs ? "true" : "false");
        builder.UseSetting("Logs:Directory", _logs);
        builder.UseSetting("Secrets:EncryptionKey", Convert.ToBase64String(new byte[32]));
        builder.UseSetting("App:PublicUrl", "https://api.test");
        builder.ConfigureServices(services =>
        {
            services.RemoveAll(typeof(DbContextOptions<AppDbContext>));
            services.RemoveAll(typeof(IDbContextOptionsConfiguration<AppDbContext>));
            ConfigureDatabase(services);
            services.RemoveAll<TimeProvider>();
            services.AddSingleton<TimeProvider>(Clock);
            services.RemoveAll<IImageStore>();
            services.AddSingleton<IImageStore>(Images);
            services.RemoveAll<IFactusPayClient>();
            services.AddSingleton<IFactusPayClient>(Factus);
            services.RemoveAll<IAgentWebhookClient>();
            services.AddSingleton<IAgentWebhookClient>(Webhook);
        });
    }

    public Task<HttpClient> OwnerClientAsync() => SignedInAsync(OwnerUsername, OwnerPassword);

    public async Task<HttpClient> SignedInAsync(string username, string password)
    {
        var client = CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(username, password));
        response.EnsureSuccessStatusCode();
        var login = await response.Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.AccessToken);
        return client;
    }

    public async Task<CreateBusinessResponse> CreateBusinessAsync(string username, string password, string businessName = "Club")
    {
        using var owner = await OwnerClientAsync();
        var response = await owner.PostAsJsonAsync("/api/platform/businesses", new CreateBusinessRequest(businessName, "Owner", username));
        response.EnsureSuccessStatusCode();
        var created = (await response.Content.ReadFromJsonAsync<CreateBusinessResponse>())!;
        using var staff = await SignedInAsync(username, created.TemporaryPassword);
        var change = await staff.PostAsJsonAsync("/api/auth/password", new ChangePasswordRequest(created.TemporaryPassword, password));
        change.EnsureSuccessStatusCode();
        return created;
    }

    public HttpClient ClientFor(Guid businessId, string role = "Admin")
    {
        EnsureTrial(businessId);
        var client = CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", Token(businessId, role));
        return client;
    }

    private void EnsureTrial(Guid businessId)
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        if (db.Subscriptions.Any(s => s.BusinessId == businessId))
            return;
        db.Subscriptions.Add(Subscription.StartTrial(businessId, Clock.GetUtcNow(), SubscriptionTerms.DefaultMonthlyPrice));
        db.SaveChanges();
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
