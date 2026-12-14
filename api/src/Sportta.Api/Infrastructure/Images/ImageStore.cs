using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Sportta.Api.Infrastructure.Errors;

namespace Sportta.Api.Infrastructure.Images;

public record UploadedFile(string FileId, string FilePath);

public interface IImageStore
{
    Task<UploadedFile> UploadAsync(byte[] content, string fileName, string folder, CancellationToken token);
    Task DeleteAsync(string fileId, CancellationToken token);
    string UrlFor(string filePath, int width);
}

public class ImageKitOptions
{
    public string? PrivateKey { get; set; }
    public string? UrlEndpoint { get; set; }

    public bool IsConfigured => !string.IsNullOrWhiteSpace(PrivateKey) && !string.IsNullOrWhiteSpace(UrlEndpoint);
}

public class ImageKitStore(HttpClient http, ImageKitOptions options, ILogger<ImageKitStore> logger) : IImageStore
{
    public const string UploadUrl = "https://upload.imagekit.io/api/v1/files/upload";
    public const string ApiUrl = "https://api.imagekit.io/v1/files/";
    private const int Quality = 80;

    public async Task<UploadedFile> UploadAsync(byte[] content, string fileName, string folder, CancellationToken token)
    {
        EnsureConfigured();
        using var form = new MultipartFormDataContent
        {
            { new ByteArrayContent(content), "file", fileName },
            { new StringContent(fileName), "fileName" },
            { new StringContent(folder), "folder" },
            { new StringContent("true"), "useUniqueFileName" }
        };
        using var request = new HttpRequestMessage(HttpMethod.Post, UploadUrl) { Content = form };
        request.Headers.Authorization = Basic();
        using var response = await SendAsync(request, token);
        if (!response.IsSuccessStatusCode)
        {
            logger.LogWarning("Image upload answered {StatusCode}", (int)response.StatusCode);
            throw Unavailable();
        }

        var body = await response.Content.ReadAsStringAsync(token);
        try
        {
            using var document = JsonDocument.Parse(body);
            var root = document.RootElement;
            return new UploadedFile(root.GetProperty("fileId").GetString()!, root.GetProperty("filePath").GetString()!);
        }
        catch (Exception exception) when (exception is JsonException or KeyNotFoundException or InvalidOperationException)
        {
            logger.LogWarning("Image upload answered an unreadable body");
            throw Unavailable();
        }
    }

    public async Task DeleteAsync(string fileId, CancellationToken token)
    {
        EnsureConfigured();
        using var request = new HttpRequestMessage(HttpMethod.Delete, ApiUrl + Uri.EscapeDataString(fileId));
        request.Headers.Authorization = Basic();
        using var response = await http.SendAsync(request, token);
        if (response.StatusCode != HttpStatusCode.NotFound && !response.IsSuccessStatusCode)
            throw new HttpRequestException($"Image delete answered {(int)response.StatusCode}");
    }

    public string UrlFor(string filePath, int width) =>
        $"{(options.UrlEndpoint ?? "").TrimEnd('/')}/{filePath.TrimStart('/')}?tr=w-{width},q-{Quality},f-auto";

    private async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token)
    {
        try
        {
            return await http.SendAsync(request, token);
        }
        catch (Exception exception) when (exception is HttpRequestException or TaskCanceledException && !token.IsCancellationRequested)
        {
            logger.LogWarning(exception, "Image store is unreachable");
            throw Unavailable();
        }
    }

    private void EnsureConfigured()
    {
        if (!options.IsConfigured)
            throw Unavailable();
    }

    private AuthenticationHeaderValue Basic() =>
        new("Basic", Convert.ToBase64String(Encoding.UTF8.GetBytes(options.PrivateKey + ":")));

    private static DomainException Unavailable() =>
        new("IMAGE_STORE_UNAVAILABLE", "No fue posible guardar la imagen. Intenta de nuevo.", StatusCodes.Status503ServiceUnavailable);
}

public static class ImagesSetup
{
    private static readonly TimeSpan CallTimeout = TimeSpan.FromSeconds(30);

    public static IServiceCollection AddImages(this IServiceCollection services)
    {
        services.AddSingleton(provider =>
            provider.GetRequiredService<IConfiguration>().GetSection("Images:ImageKit").Get<ImageKitOptions>() ?? new ImageKitOptions());
        services.AddHttpClient<IImageStore, ImageKitStore>(client => client.Timeout = CallTimeout);
        return services;
    }
}
