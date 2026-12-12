using System.Text.RegularExpressions;

namespace Sportta.Api.Models;

public static partial class Slugs
{
    private const int MaxLength = 60;

    public static string Of(string text)
    {
        var slug = NotAllowed().Replace(TextNormalizer.Normalize(text), "-").Trim('-');
        slug = slug.Length > MaxLength ? slug[..MaxLength].Trim('-') : slug;
        return slug.Length > 0 ? slug : "centro";
    }

    [GeneratedRegex("[^a-z0-9]+")]
    private static partial Regex NotAllowed();
}
