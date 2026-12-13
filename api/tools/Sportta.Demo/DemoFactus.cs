using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;
using Sportta.Api.Infrastructure.Payments;

namespace Sportta.Demo;

public class DemoFactus : IFactusPayClient
{
    private const int GridSize = 25;
    private const int CellSize = 8;
    private static readonly TimeSpan PaysAfter = TimeSpan.FromSeconds(20);

    private readonly ConcurrentDictionary<string, (DateTimeOffset At, int Amount)> _created = new();

    public Task<Collection> CreateAsync(FactusCredentials credentials, string reference, int amount, TimeSpan expiration, CancellationToken token)
    {
        _created[reference] = (DateTimeOffset.UtcNow, amount);
        return Task.FromResult(new Collection(reference, "ready", amount, "demo@breb", Image(reference)));
    }

    public Task<Collection> GetAsync(FactusCredentials credentials, string reference, CancellationToken token)
    {
        if (!_created.TryGetValue(reference, out var charge))
            return Task.FromResult(new Collection(reference, Collection.NotFound, 0, null, null));
        var status = DateTimeOffset.UtcNow - charge.At >= PaysAfter ? "paid" : "ready";
        return Task.FromResult(new Collection(reference, status, charge.Amount, "demo@breb", null));
    }

    private static string Image(string reference)
    {
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(reference));
        var size = GridSize * CellSize;
        var cells = new StringBuilder();
        for (var row = 0; row < GridSize; row++)
        for (var column = 0; column < GridSize; column++)
            if (IsFilled(hash, row, column))
                cells.Append($"<rect x=\"{column * CellSize}\" y=\"{row * CellSize}\" width=\"{CellSize}\" height=\"{CellSize}\"/>");
        var svg = $"<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 {size} {size}\"><rect width=\"{size}\" height=\"{size}\" fill=\"#fff\"/><g fill=\"#111\">{cells}</g></svg>";
        return "data:image/svg+xml;base64," + Convert.ToBase64String(Encoding.UTF8.GetBytes(svg));
    }

    private static bool IsFilled(byte[] hash, int row, int column)
    {
        var inFinder = (row < 7 || row >= GridSize - 7) && (column < 7 || column >= GridSize - 7) && !(row >= 7 && column >= 7);
        if (inFinder)
            return IsFinderCell(row % (GridSize - 7), column % (GridSize - 7), row, column);
        var bit = (row * GridSize + column) % (hash.Length * 8);
        return (hash[bit / 8] >> (bit % 8) & 1) == 1;
    }

    private static bool IsFinderCell(int _, int __, int row, int column)
    {
        var localRow = row < 7 ? row : row - (GridSize - 7);
        var localColumn = column < 7 ? column : column - (GridSize - 7);
        var onRing = localRow is 0 or 6 || localColumn is 0 or 6;
        var inCore = localRow is >= 2 and <= 4 && localColumn is >= 2 and <= 4;
        return onRing || inCore;
    }
}
