using System.Net.Http.Headers;
using SkiaSharp;
using Sportta.Api.Infrastructure.Errors;

namespace Sportta.Api.Infrastructure.Storage;

public class StorageOptions
{
    public string Provider { get; set; } = "local";
    public string? SupabaseUrl { get; set; }
    public string? ServiceKey { get; set; }
    public string Bucket { get; set; } = "centers";
}

public interface IPhotoStorage
{
    Task SaveAsync(string path, byte[] data, CancellationToken token);
    Task DeleteAsync(IReadOnlyList<string> paths, CancellationToken token);
    string UrlOf(string path);
}

public class SupabasePhotoStorage(HttpClient http, StorageOptions options) : IPhotoStorage
{
    public async Task SaveAsync(string path, byte[] data, CancellationToken token)
    {
        using var request = Authorized(HttpMethod.Post, $"object/{options.Bucket}/{path}");
        request.Headers.Add("x-upsert", "true");
        request.Content = new ByteArrayContent(data);
        request.Content.Headers.ContentType = new MediaTypeHeaderValue("image/webp");
        using var response = await http.SendAsync(request, token);
        if (!response.IsSuccessStatusCode)
            throw new HttpRequestException($"Photo storage answered {(int)response.StatusCode}.");
    }

    public async Task DeleteAsync(IReadOnlyList<string> paths, CancellationToken token)
    {
        if (paths.Count == 0)
            return;
        using var request = Authorized(HttpMethod.Delete, $"object/{options.Bucket}");
        request.Content = JsonContent.Create(new { prefixes = paths });
        using var response = await http.SendAsync(request, token);
        if (!response.IsSuccessStatusCode)
            throw new HttpRequestException($"Photo storage answered {(int)response.StatusCode}.");
    }

    public string UrlOf(string path) =>
        $"{options.SupabaseUrl!.TrimEnd('/')}/storage/v1/object/public/{options.Bucket}/{path}";

    private HttpRequestMessage Authorized(HttpMethod method, string relative)
    {
        var request = new HttpRequestMessage(method, $"{options.SupabaseUrl!.TrimEnd('/')}/storage/v1/{relative}");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", options.ServiceKey);
        request.Headers.Add("apikey", options.ServiceKey);
        return request;
    }
}

public class LocalPhotoStorage(StorageOptions options, IConfiguration configuration, IHostEnvironment environment) : IPhotoStorage
{
    public const string RequestPath = "/uploads";

    public string Root => Path.Combine(environment.ContentRootPath, "uploads", options.Bucket);

    public async Task SaveAsync(string path, byte[] data, CancellationToken token)
    {
        var file = Path.Combine(Root, path);
        Directory.CreateDirectory(Path.GetDirectoryName(file)!);
        await File.WriteAllBytesAsync(file, data, token);
    }

    public Task DeleteAsync(IReadOnlyList<string> paths, CancellationToken token)
    {
        foreach (var path in paths)
            File.Delete(Path.Combine(Root, path));
        return Task.CompletedTask;
    }

    public string UrlOf(string path) =>
        $"{(configuration["App:PublicUrl"] ?? "").TrimEnd('/')}{RequestPath}/{path}";
}

public record ProcessedPhoto(int Width, IReadOnlyDictionary<int, byte[]> Sizes);

public static class PhotoProcessor
{
    public const int MaxBytes = 5 * 1024 * 1024;
    public static readonly int[] Widths = [400, 800, 1600];
    private const int MaxPixels = 40_000_000;
    private const int Quality = 80;

    public static ProcessedPhoto Process(byte[] source)
    {
        using var data = SKData.CreateCopy(source);
        using var codec = SKCodec.Create(data) ?? throw Invalid();
        if (codec.EncodedFormat is not (SKEncodedImageFormat.Jpeg or SKEncodedImageFormat.Png or SKEncodedImageFormat.Webp))
            throw Invalid();
        if ((long)codec.Info.Width * codec.Info.Height > MaxPixels)
            throw Invalid();
        using var bitmap = SKBitmap.Decode(codec) ?? throw Invalid();
        var sizes = new Dictionary<int, byte[]>();
        foreach (var width in Widths)
            sizes[width] = Encode(bitmap, Math.Min(width, bitmap.Width));
        return new ProcessedPhoto(bitmap.Width, sizes);
    }

    public static string PathOf(string key, int width) => $"{key}-{width}.webp";

    private static byte[] Encode(SKBitmap bitmap, int width)
    {
        var height = Math.Max(1, (int)Math.Round((double)bitmap.Height * width / bitmap.Width));
        using var resized = bitmap.Resize(new SKImageInfo(width, height), SKSamplingOptions.Default)
            ?? throw Invalid();
        using var image = SKImage.FromBitmap(resized);
        using var encoded = image.Encode(SKEncodedImageFormat.Webp, Quality);
        return encoded.ToArray();
    }

    private static DomainException Invalid() =>
        new("INVALID_IMAGE", "La imagen no es válida. Usa JPG, PNG o WebP.");
}

public static class StorageSetup
{
    public static IServiceCollection AddPhotoStorage(this IServiceCollection services, IConfiguration configuration)
    {
        var options = configuration.GetSection("Storage").Get<StorageOptions>() ?? new StorageOptions();
        services.AddSingleton(options);
        if (options.Provider.Equals("supabase", StringComparison.OrdinalIgnoreCase))
        {
            services.AddHttpClient<IPhotoStorage, SupabasePhotoStorage>(client => client.Timeout = TimeSpan.FromSeconds(20));
        }
        else
        {
            services.AddSingleton<IPhotoStorage, LocalPhotoStorage>();
        }

        return services;
    }
}
