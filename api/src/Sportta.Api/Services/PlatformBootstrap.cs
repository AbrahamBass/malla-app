using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public static class PlatformBootstrap
{
    private const string DefaultFullName = "Dueño de la plataforma";

    public static async Task EnsureOwnerAsync(IServiceProvider services, CancellationToken token = default)
    {
        await using var scope = services.CreateAsyncScope();
        var configuration = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var username = configuration["Platform:Owner:Username"]?.Trim().ToLowerInvariant();
        var password = configuration["Platform:Owner:Password"];
        if (string.IsNullOrEmpty(username) || string.IsNullOrEmpty(password))
            return;

        var accounts = scope.ServiceProvider.GetRequiredService<IAccountRepository>();
        if (await accounts.HasPlatformAdminAsync(token))
            return;
        if (await accounts.UsernameExistsAsync(username, token))
            throw new InvalidOperationException("Platform:Owner:Username is already used by a business employee.");

        accounts.Add(new PlatformAdmin
        {
            FullName = configuration["Platform:Owner:FullName"] ?? DefaultFullName,
            Username = username,
            PasswordHash = scope.ServiceProvider.GetRequiredService<Passwords>().Hash(password)
        });
        await accounts.SaveAsync(token);
        scope.ServiceProvider.GetRequiredService<ILogger<AccountRepository>>().LogInformation("Platform owner created");
    }
}
