using System.Security.Cryptography;
using System.Text;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Payments;

namespace Sportta.Api.Services;

public class PlatformPayments(IConfiguration configuration)
{
    private static readonly Guid TokenKey = new("00000000-0000-0000-0000-00000000f0f0");

    private const int DefaultQrLifetimeMinutes = 1440;

    public TimeSpan QrLifetime =>
        TimeSpan.FromMinutes(configuration.GetValue("Subscription:QrLifetimeMinutes", DefaultQrLifetimeMinutes));

    public FactusCredentials Credentials()
    {
        var email = configuration["Platform:Factus:Email"];
        var password = configuration["Platform:Factus:Password"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrEmpty(password))
            throw new DomainException(
                "PLATFORM_PAYMENTS_NOT_CONFIGURED", "El cobro de suscripciones no está disponible por ahora.",
                StatusCodes.Status503ServiceUnavailable);
        return new FactusCredentials(TokenKey, email, password);
    }

    public bool IsWebhookKey(string? key)
    {
        var expected = configuration["Platform:Factus:WebhookKey"];
        return !string.IsNullOrEmpty(expected) && !string.IsNullOrEmpty(key)
            && CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(expected), Encoding.UTF8.GetBytes(key));
    }
}
