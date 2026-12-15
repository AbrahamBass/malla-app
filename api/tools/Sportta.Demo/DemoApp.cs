using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Infrastructure.Images;
using Sportta.Api.Infrastructure.Payments;
using Sportta.Api.Infrastructure.Tenancy;

namespace Sportta.Demo;

public class DemoHost : WebApplicationFactory<global::Program>
{
    public const string OwnerUsername = "platform";

    public const string OwnerPassword = "Demo-Platform-2026";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Demo");
        builder.UseSetting("Jwt:Key", Secret());
        builder.UseSetting("Platform:Owner:Username", OwnerUsername);
        builder.UseSetting("Platform:Owner:Password", OwnerPassword);
        builder.UseSetting("Public:CacheSeconds", "0");
        builder.UseSetting("Auth:AttemptsPerMinute", "1000");
        builder.UseSetting("App:LandingUrl", "http://localhost:4322");
        builder.UseSetting("Platform:Factus:Email", "demo@example.com");
        builder.UseSetting("Platform:Factus:Password", "demo");
        builder.UseSetting("Platform:Factus:WebhookKey", Secret());
        builder.UseSetting("Secrets:EncryptionKey", Secret());
        builder.UseSetting("Jobs:Enabled", "false");
        builder.UseSetting("Logs:Directory", Path.Combine(Path.GetTempPath(), "sportta-demo-logs"));
        builder.ConfigureServices(services =>
        {
            services.RemoveAll(typeof(DbContextOptions<AppDbContext>));
            services.RemoveAll(typeof(IDbContextOptionsConfiguration<AppDbContext>));
            services.AddDbContext<AppDbContext>((provider, options) =>
                options.UseInMemoryDatabase("demo").AddInterceptors(provider.GetRequiredService<AuditInterceptor>()));
            services.RemoveAll<IImageStore>();
            services.AddSingleton<IImageStore, DemoImageStore>();
            services.RemoveAll<IFactusPayClient>();
            services.AddSingleton<IFactusPayClient, DemoFactus>();
        });
    }

    private static string Secret() => Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
}

public static class DemoApp
{
    private const int DefaultPort = 8080;

    public static async Task Main(string[] args)
    {
        var port = args.Length > 0 && int.TryParse(args[0], out var chosen) ? chosen : DefaultPort;
        Environment.SetEnvironmentVariable("ASPNETCORE_TEST_CONTENTROOT_SPORTTA_API", AppContext.BaseDirectory);
        await using var host = new DemoHost();
        host.UseKestrel(port);
        host.StartServer();
        await SeedAsync(host);
        Console.WriteLine($"Demo API ready on http://localhost:{port}. Data lives in memory and is lost on stop.");
        await Task.Delay(Timeout.Infinite);
    }

    private static async Task SeedAsync(DemoHost host)
    {
        var path = Path.Combine(AppContext.BaseDirectory, "demo-user.json");
        var user = JsonSerializer.Deserialize<DemoUser>(await File.ReadAllTextAsync(path))!;
        using var owner = await SignedIn(host, DemoHost.OwnerUsername, DemoHost.OwnerPassword);
        var response = await owner.PostAsJsonAsync(
            "/api/platform/businesses", new CreateBusinessRequest(user.BusinessName, user.FullName, user.Username));
        response.EnsureSuccessStatusCode();
        var business = (await response.Content.ReadFromJsonAsync<CreateBusinessResponse>())!;
        using var staff = await SignedIn(host, user.Username, business.TemporaryPassword);
        (await staff.PostAsJsonAsync("/api/auth/password", new ChangePasswordRequest(business.TemporaryPassword, user.Password)))
            .EnsureSuccessStatusCode();

        using var scope = host.Services.CreateScope();
        scope.ServiceProvider.GetRequiredService<ITenantContext>().Use(business.BusinessId);
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        DemoData.Fill(db);
        await db.SaveChangesAsync();
        await DemoClasses.SeedAsync(staff);
        await SeedOtherBusinessesAsync(host, owner, user.Password);
        await DemoCenters.SeedAsync((username, password) => SignedIn(host, username, password), owner);
    }

    private static async Task SeedOtherBusinessesAsync(DemoHost host, HttpClient owner, string password)
    {
        var grace = await CreateBusiness(host, owner, "Cancha Norte", "norte", password);
        var blocked = await CreateBusiness(host, owner, "Club Sur", "sur", password);
        var paid = await CreateBusiness(host, owner, "Padel Plus", "plus", null);
        var suspended = await CreateBusiness(host, owner, "Arena Oeste", "oeste", null);
        using var scope = host.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var now = DateTimeOffset.UtcNow;
        await ShiftTrial(db, grace, now.AddDays(-2));
        await ShiftTrial(db, blocked, now.AddDays(-30));
        using var payment = new HttpRequestMessage(HttpMethod.Post, $"/api/platform/businesses/{paid}/payments")
        {
            Content = JsonContent.Create(new ManualPaymentRequest("Transferencia de demostración", null))
        };
        payment.Headers.Add(IdempotencyFilter.Header, Guid.NewGuid().ToString());
        (await owner.SendAsync(payment)).EnsureSuccessStatusCode();
        (await owner.PostAsync($"/api/platform/businesses/{suspended}/suspend", null)).EnsureSuccessStatusCode();
    }

    private static async Task<Guid> CreateBusiness(DemoHost host, HttpClient owner, string name, string username, string? password)
    {
        var response = await owner.PostAsJsonAsync("/api/platform/businesses", new CreateBusinessRequest(name, "Usuario " + name, username));
        response.EnsureSuccessStatusCode();
        var created = (await response.Content.ReadFromJsonAsync<CreateBusinessResponse>())!;
        if (password is null)
            return created.BusinessId;
        using var staff = await SignedIn(host, username, created.TemporaryPassword);
        (await staff.PostAsJsonAsync("/api/auth/password", new ChangePasswordRequest(created.TemporaryPassword, password)))
            .EnsureSuccessStatusCode();
        return created.BusinessId;
    }

    private static async Task ShiftTrial(AppDbContext db, Guid businessId, DateTimeOffset trialEndsAt)
    {
        var subscription = await db.Subscriptions.SingleAsync(s => s.BusinessId == businessId);
        subscription.TrialEndsAt = trialEndsAt;
        await db.SaveChangesAsync();
    }

    private static async Task<HttpClient> SignedIn(DemoHost host, string username, string password)
    {
        var client = host.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(username, password));
        response.EnsureSuccessStatusCode();
        var login = (await response.Content.ReadFromJsonAsync<LoginResponse>())!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login.AccessToken);
        return client;
    }
}

public record DemoUser(string BusinessName, string FullName, string Username, string Password);
