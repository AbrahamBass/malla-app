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
using Sportta.Api.Infrastructure.Tenancy;

namespace Sportta.Demo;

public class DemoHost : WebApplicationFactory<global::Program>
{
    public const string OwnerUsername = "platform";

    public string OwnerPassword { get; } = Secret();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Demo");
        builder.UseSetting("Jwt:Key", Secret());
        builder.UseSetting("Platform:Owner:Username", OwnerUsername);
        builder.UseSetting("Platform:Owner:Password", OwnerPassword);
        builder.UseSetting("Secrets:EncryptionKey", Secret());
        builder.UseSetting("Jobs:Enabled", "false");
        builder.UseSetting("Logs:Directory", Path.Combine(Path.GetTempPath(), "sportta-demo-logs"));
        builder.ConfigureServices(services =>
        {
            services.RemoveAll(typeof(DbContextOptions<AppDbContext>));
            services.RemoveAll(typeof(IDbContextOptionsConfiguration<AppDbContext>));
            services.AddDbContext<AppDbContext>((provider, options) =>
                options.UseInMemoryDatabase("demo").AddInterceptors(provider.GetRequiredService<AuditInterceptor>()));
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
        using var owner = await SignedIn(host, DemoHost.OwnerUsername, host.OwnerPassword);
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
