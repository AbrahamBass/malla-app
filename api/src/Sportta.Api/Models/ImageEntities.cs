namespace Sportta.Api.Models;

public enum ImageOwner { Court, Center, Instructor }

public static class ImageRules
{
    public const int MaxBytes = 5 * 1024 * 1024;
    public const int MaxDimension = 4000;
    public const int MaxPerCourt = 5;
    public const int MaxPerCenter = 6;
    public const int MaxPerInstructor = 1;

    public static int LimitFor(ImageOwner owner) => owner switch
    {
        ImageOwner.Court => MaxPerCourt,
        ImageOwner.Center => MaxPerCenter,
        _ => MaxPerInstructor
    };
}

public class StoredImage : TenantEntity
{
    public ImageOwner Owner { get; set; }
    public Guid? OwnerId { get; set; }
    public int Position { get; set; }
    public required string FileId { get; set; }
    public required string FilePath { get; set; }
    public int Width { get; set; }
    public int Height { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
