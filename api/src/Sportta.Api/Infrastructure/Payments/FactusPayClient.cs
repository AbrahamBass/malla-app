using System.Collections.Concurrent;
using System.Globalization;
using System.Net;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Sportta.Api.Infrastructure.Errors;

namespace Sportta.Api.Infrastructure.Payments;

public record FactusCredentials(Guid BusinessId, string Email, string Password);

public class FactusLimits
{
    public int MinimumCharge { get; set; } = 10_000;
    public int MaximumCharge { get; set; } = 12_100_000;
}

public record Collection(string ReferenceCode, string Status, decimal Amount, string? BrebKey, string? Qr)
{
    public bool IsPaid => Status == "paid";
    public const string NotFound = "not_found";

    public bool HasFailed => Status is "failed" or NotFound;
}

public interface IFactusPayClient
{
    Task<Collection> CreateAsync(FactusCredentials credentials, string reference, int amount, TimeSpan expiration, CancellationToken token);
    Task<Collection> GetAsync(FactusCredentials credentials, string reference, CancellationToken token);
}

public class FactusTokens
{
    private readonly ConcurrentDictionary<Guid, string> _tokens = new();
    private readonly ConcurrentDictionary<Guid, SemaphoreSlim> _gates = new();

    public async Task<string> GetAsync(Guid businessId, string? rejected, Func<Task<string>> signIn, CancellationToken token)
    {
        var gate = _gates.GetOrAdd(businessId, _ => new SemaphoreSlim(1, 1));
        await gate.WaitAsync(token);
        try
        {
            if (_tokens.TryGetValue(businessId, out var current) && current != rejected)
                return current;
            return _tokens[businessId] = await signIn();
        }
        finally
        {
            gate.Release();
        }
    }

    public void Forget(Guid businessId) => _tokens.TryRemove(businessId, out _);
}

public class FactusPayClient(HttpClient http, FactusTokens tokens, ILogger<FactusPayClient> logger) : IFactusPayClient
{
    private const int MaxMessageLength = 200;

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        NumberHandling = JsonNumberHandling.AllowReadingFromString
    };

    public Task<Collection> CreateAsync(FactusCredentials credentials, string reference, int amount, TimeSpan expiration, CancellationToken token) =>
        SendAsync(credentials, () => new HttpRequestMessage(HttpMethod.Post, "v1/collections")
        {
            Content = Body(new Dictionary<string, object>
            {
                ["reference_code"] = reference,
                ["amount"] = amount.ToString(CultureInfo.InvariantCulture),
                ["expiration"] = (int)expiration.TotalSeconds
            })
        }, token);

    public Task<Collection> GetAsync(FactusCredentials credentials, string reference, CancellationToken token) =>
        SendAsync(credentials, () => new HttpRequestMessage(HttpMethod.Get, $"v1/collections/{Uri.EscapeDataString(reference)}"), token);

    private async Task<Collection> SendAsync(FactusCredentials credentials, Func<HttpRequestMessage> build, CancellationToken token)
    {
        var access = await TokenAsync(credentials, null, token);
        var response = await AuthorizedAsync(build(), access, token);
        if (response.StatusCode == HttpStatusCode.Unauthorized)
        {
            response.Dispose();
            response = await AuthorizedAsync(build(), await TokenAsync(credentials, access, token), token);
        }

        using (response)
        {
            if (response.StatusCode == HttpStatusCode.NotFound && build().Method == HttpMethod.Get)
                return new Collection(string.Empty, Collection.NotFound, 0, null, null);
            if (!response.IsSuccessStatusCode)
                throw await RejectionAsync(response, token);
            var envelope = await ReadAsync<CollectionEnvelope>(response, token);
            var data = envelope.Data ?? throw Failure("empty response");
            return new Collection(data.ReferenceCode, data.Status, data.Amount, data.BrebKey, data.Qr);
        }
    }

    private async Task<HttpResponseMessage> AuthorizedAsync(HttpRequestMessage request, string access, CancellationToken token)
    {
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", access);
        return await http.SendAsync(request, token);
    }

    private Task<string> TokenAsync(FactusCredentials credentials, string? rejected, CancellationToken token) =>
        tokens.GetAsync(credentials.BusinessId, rejected, async () =>
        {
            using var response = await http.PostAsync("auth", Body(new { email = credentials.Email, password = credentials.Password }), token);
            if (!response.IsSuccessStatusCode)
                throw Failure($"sign in status {(int)response.StatusCode}");
            return (await ReadAsync<TokenEnvelope>(response, token)).Token ?? throw Failure("sign in without token");
        }, token);

    private static StringContent Body(object value) =>
        new(JsonSerializer.Serialize(value), Encoding.UTF8, "application/json");

    private static async Task<T> ReadAsync<T>(HttpResponseMessage response, CancellationToken token)
    {
        try
        {
            return JsonSerializer.Deserialize<T>(await response.Content.ReadAsStringAsync(token), Json)
                ?? throw Failure("unreadable response");
        }
        catch (JsonException)
        {
            throw Failure("unreadable response");
        }
    }

    private async Task<DomainException> RejectionAsync(HttpResponseMessage response, CancellationToken token)
    {
        var status = (int)response.StatusCode;
        var message = await ProviderMessageAsync(response, token);
        logger.LogWarning("Factus Pay answered {StatusCode} to {Method} {Path}: {ProviderMessage}",
            status, response.RequestMessage?.Method, response.RequestMessage?.RequestUri?.AbsolutePath, message ?? "no message");
        var isRejection = status is 400 or 422 && message is not null;
        return isRejection
            ? new DomainException("PAYMENT_PROVIDER_REJECTED", $"Factus Pay rechazó el cobro: {message}", StatusCodes.Status422UnprocessableEntity)
            : Failure($"status {status}");
    }

    private static async Task<string?> ProviderMessageAsync(HttpResponseMessage response, CancellationToken token)
    {
        try
        {
            using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync(token));
            var root = document.RootElement;
            if (root.TryGetProperty("errors", out var errors) && FirstError(errors) is { } detail)
                return Trim(detail);
            return root.TryGetProperty("message", out var message) && message.ValueKind == JsonValueKind.String
                ? Trim(message.GetString()!)
                : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    private static string? FirstError(JsonElement errors)
    {
        if (errors.ValueKind != JsonValueKind.Object)
            return null;
        foreach (var field in errors.EnumerateObject())
        {
            var first = field.Value.ValueKind == JsonValueKind.Array ? field.Value.EnumerateArray().FirstOrDefault() : field.Value;
            if (first.ValueKind == JsonValueKind.String)
                return first.GetString();
        }

        return null;
    }

    private static string Trim(string message) => message.Length <= MaxMessageLength ? message : message[..MaxMessageLength];

    private static DomainException Failure(string detail) =>
        new("PAYMENT_PROVIDER_ERROR", $"Factus Pay no respondió correctamente ({detail}).", StatusCodes.Status502BadGateway);

    private record TokenEnvelope(string? Token);

    private record CollectionEnvelope(CollectionData? Data);

    private record CollectionData(
        [property: JsonPropertyName("reference_code")] string ReferenceCode,
        string Status,
        decimal Amount,
        [property: JsonPropertyName("breb_key")] string? BrebKey,
        string? Qr);
}

public class SecretBox(IConfiguration configuration)
{
    private const int NonceSize = 12;
    private const int TagSize = 16;
    private const int KeySize = 32;

    public string Seal(string plain)
    {
        var data = Encoding.UTF8.GetBytes(plain);
        var packed = new byte[NonceSize + TagSize + data.Length];
        RandomNumberGenerator.Fill(packed.AsSpan(0, NonceSize));
        using var aes = new AesGcm(Key(), TagSize);
        aes.Encrypt(packed.AsSpan(0, NonceSize), data, packed.AsSpan(NonceSize + TagSize), packed.AsSpan(NonceSize, TagSize));
        return Convert.ToBase64String(packed);
    }

    public string Open(string sealedText)
    {
        var packed = Convert.FromBase64String(sealedText);
        var plain = new byte[packed.Length - NonceSize - TagSize];
        using var aes = new AesGcm(Key(), TagSize);
        aes.Decrypt(packed.AsSpan(0, NonceSize), packed.AsSpan(NonceSize + TagSize), packed.AsSpan(NonceSize, TagSize), plain);
        return Encoding.UTF8.GetString(plain);
    }

    private byte[] Key()
    {
        var key = Convert.FromBase64String(configuration["Secrets:EncryptionKey"] ?? "");
        return key.Length == KeySize
            ? key
            : throw new InvalidOperationException($"Secrets:EncryptionKey must be {KeySize} bytes in base64.");
    }
}

public static class PaymentsSetup
{
    private const string SandboxUrl = "https://pay-api-sandbox.factus.com.co/";
    private static readonly TimeSpan CallTimeout = TimeSpan.FromSeconds(6);

    public static IServiceCollection AddFactusPay(this IServiceCollection services)
    {
        services.AddSingleton<SecretBox>();
        services.AddSingleton<FactusTokens>();
        services.AddSingleton(provider =>
            provider.GetRequiredService<IConfiguration>().GetSection("Factus").Get<FactusLimits>() ?? new FactusLimits());
        services.AddHttpClient<IFactusPayClient, FactusPayClient>((provider, client) =>
        {
            var url = provider.GetRequiredService<IConfiguration>()["Factus:BaseUrl"] ?? SandboxUrl;
            client.BaseAddress = new Uri(url.TrimEnd('/') + "/");
            client.Timeout = CallTimeout;
            client.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        }).ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler { AllowAutoRedirect = false });
        return services;
    }
}
