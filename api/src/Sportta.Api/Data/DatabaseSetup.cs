using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Sportta.Api.Infrastructure.Tenancy;

namespace Sportta.Api.Data;

public static class DatabaseSetup
{
    private const int CommandTimeoutSeconds = 5;

    public static IServiceCollection AddDatabase(this IServiceCollection services)
    {
        services.AddSingleton<SlowQueryInterceptor>();
        services.AddSingleton<AuditInterceptor>();
        services.AddDbContext<AppDbContext>((provider, options) =>
        {
            Configure(options, provider.GetRequiredService<IConfiguration>().GetConnectionString("Default"));
            options.AddInterceptors(
                provider.GetRequiredService<SlowQueryInterceptor>(),
                provider.GetRequiredService<AuditInterceptor>());
        });
        return services;
    }

    public static void Configure(DbContextOptionsBuilder options, string? connectionString) =>
        options.UseNpgsql(connectionString, npgsql => npgsql.CommandTimeout(CommandTimeoutSeconds))
            .UseSnakeCaseNamingConvention();
}

public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>();
        DatabaseSetup.Configure(options, "Host=localhost;Database=sportta_design");
        return new AppDbContext(options.Options, new TenantContext(new HttpContextAccessor()));
    }
}
