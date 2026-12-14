using Microsoft.AspNetCore.Http;
using System.Collections.Concurrent;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Images;

namespace Sportta.Api.Tests;

public static class TestImages
{
    public static byte[] Png(int width, int height)
    {
        var bytes = new List<byte> { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13 };
        bytes.AddRange("IHDR"u8.ToArray());
        bytes.AddRange(BigEndian32(width));
        bytes.AddRange(BigEndian32(height));
        bytes.AddRange(new byte[] { 8, 6, 0, 0, 0, 0, 0, 0, 0 });
        return [.. bytes];
    }

    public static byte[] Jpeg(int width, int height) =>
    [
        0xFF, 0xD8, 0xFF, 0xE0, 0, 4, 0, 0,
        0xFF, 0xC0, 0, 17, 8, (byte)(height >> 8), (byte)height, (byte)(width >> 8), (byte)width, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1
    ];

    public static byte[] WebpLossy(int width, int height) =>
        Riff("VP8 ", [0, 0, 0, 0x9D, 0x01, 0x2A, (byte)width, (byte)(width >> 8), (byte)height, (byte)(height >> 8), 0, 0]);

    public static byte[] WebpLossless(int width, int height)
    {
        var bits = (uint)(width - 1) | (uint)(height - 1) << 14;
        return Riff("VP8L", [0x2F, (byte)bits, (byte)(bits >> 8), (byte)(bits >> 16), (byte)(bits >> 24), 0, 0, 0, 0, 0]);
    }

    public static byte[] WebpExtended(int width, int height)
    {
        var w = width - 1;
        var h = height - 1;
        return Riff("VP8X", [0, 0, 0, 0, (byte)w, (byte)(w >> 8), (byte)(w >> 16), (byte)h, (byte)(h >> 8), (byte)(h >> 16)]);
    }

    public static byte[] Oversized(int megabytes)
    {
        var bytes = new byte[megabytes * 1024 * 1024];
        Png(10, 10).CopyTo(bytes, 0);
        return bytes;
    }

    private static byte[] Riff(string chunk, byte[] payload)
    {
        var bytes = new List<byte>();
        bytes.AddRange("RIFF"u8.ToArray());
        bytes.AddRange(BitConverter.GetBytes(payload.Length + 12));
        bytes.AddRange("WEBP"u8.ToArray());
        bytes.AddRange(System.Text.Encoding.ASCII.GetBytes(chunk));
        bytes.AddRange(BitConverter.GetBytes(payload.Length));
        bytes.AddRange(payload);
        return [.. bytes];
    }

    private static byte[] BigEndian32(int value) => [(byte)(value >> 24), (byte)(value >> 16), (byte)(value >> 8), (byte)value];
}

public class FakeImageStore : IImageStore
{
    private readonly ConcurrentQueue<string> _deleted = new();
    private readonly ConcurrentQueue<string> _uploaded = new();

    public bool IsDown { get; set; }

    public IReadOnlyCollection<string> Deleted => [.. _deleted];

    public IReadOnlyCollection<string> Uploaded => [.. _uploaded];

    public Task<UploadedFile> UploadAsync(byte[] content, string fileName, string folder, CancellationToken token)
    {
        if (IsDown)
            throw new DomainException("IMAGE_STORE_UNAVAILABLE", "down", StatusCodes.Status503ServiceUnavailable);
        var file = new UploadedFile($"file-{Guid.NewGuid():N}", $"{folder}/{fileName}");
        _uploaded.Enqueue(file.FileId);
        return Task.FromResult(file);
    }

    public Task DeleteAsync(string fileId, CancellationToken token)
    {
        _deleted.Enqueue(fileId);
        return Task.CompletedTask;
    }

    public string UrlFor(string filePath, int width) => $"https://img.test{filePath}?w={width}";
}
