using System.Collections.Concurrent;
using Sportta.Api.Infrastructure.Payments;

namespace Sportta.Api.Tests;

public class FakeFactus : IFactusPayClient
{
    private readonly ConcurrentDictionary<string, Collection> _collections = new();

    public bool IsDown { get; set; }

    public Task<Collection> CreateAsync(FactusCredentials credentials, string reference, int amount, TimeSpan expiration, CancellationToken token)
    {
        if (IsDown)
            throw new HttpRequestException("down");
        var collection = new Collection(reference, "ready", amount, "key", "data:image/png;base64,AAAA");
        _collections[reference] = collection;
        return Task.FromResult(collection);
    }

    public Task<Collection> GetAsync(FactusCredentials credentials, string reference, CancellationToken token) =>
        Task.FromResult(_collections[reference]);

    public IReadOnlyCollection<string> References => [.. _collections.Keys];

    public void MarkPaid(string reference) => _collections[reference] = _collections[reference] with { Status = "paid" };

    public void MarkPaid(string reference, decimal amount) =>
        _collections[reference] = _collections[reference] with { Status = "paid", Amount = amount };
}
