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

public enum ListingState { NotPublished, Published, Hidden }

public class PublicProfile : TenantEntity
{
    public required string Slug { get; set; }
    public string City { get; set; } = "";
    public string CitySlug { get; set; } = "";
    public string Address { get; set; } = "";
    public string Description { get; set; } = "";
    public string Whatsapp { get; set; } = "";
    public bool IsPublished { get; set; }
    public bool HiddenByPlatform { get; set; }
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    public ListingState Listing =>
        HiddenByPlatform ? ListingState.Hidden : IsPublished ? ListingState.Published : ListingState.NotPublished;
}

public record ProfileCourtView(Court Court, int Photos);

public static partial class PublicProfileRules
{
    public const int MinDescription = 20;
    private const int MinWhatsappDigits = 10;
    private const int MaxWhatsappDigits = 15;
    private const int LocalMobileDigits = 10;
    private const string ColombiaCode = "57";

    public static string NormalizeWhatsapp(string? text)
    {
        var digits = NonDigits().Replace(text ?? "", "");
        return digits.Length == LocalMobileDigits && digits[0] == '3' ? ColombiaCode + digits : digits;
    }

    public static bool IsValidWhatsapp(string digits) =>
        digits.Length is >= MinWhatsappDigits and <= MaxWhatsappDigits;

    public static IReadOnlyList<string> Missing(PublicProfile profile, IEnumerable<ProfileCourtView> courts)
    {
        var missing = new List<string>();
        if (string.IsNullOrWhiteSpace(profile.City))
            missing.Add("Escribe la ciudad.");
        if (string.IsNullOrWhiteSpace(profile.Address))
            missing.Add("Escribe la dirección.");
        if (profile.Description.Trim().Length < MinDescription)
            missing.Add($"Escribe una descripción de al menos {MinDescription} caracteres.");
        if (!IsValidWhatsapp(profile.Whatsapp))
            missing.Add("Escribe el WhatsApp con indicativo, por ejemplo 573001234567.");
        var shown = courts.Where(c => c.Court.ShowOnLanding).ToList();
        if (shown.Count == 0)
            missing.Add("Muestra al menos una cancha en la web.");
        missing.AddRange(shown.Where(c => c.Photos == 0).Select(c => $"Agrega una foto a la cancha {c.Court.Name}."));
        return missing;
    }

    [GeneratedRegex("\\D")]
    private static partial Regex NonDigits();
}
