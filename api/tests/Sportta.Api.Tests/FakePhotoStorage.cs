using System.Collections.Concurrent;
using Sportta.Api.Infrastructure.Storage;

namespace Sportta.Api.Tests;

public class FakePhotoStorage : IPhotoStorage
{
    public ConcurrentDictionary<string, byte[]> Files { get; } = new();

    public Task SaveAsync(string path, byte[] data, CancellationToken token)
    {
        Files[path] = data;
        return Task.CompletedTask;
    }

    public Task DeleteAsync(IReadOnlyList<string> paths, CancellationToken token)
    {
        foreach (var path in paths)
            Files.TryRemove(path, out _);
        return Task.CompletedTask;
    }

    public string UrlOf(string path) => $"https://files.test/{path}";
}
