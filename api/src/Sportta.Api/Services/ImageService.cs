using System.Text.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Images;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public record DeleteRemoteImage(string FileId);

public class ImageService(
    IImageRepository images,
    ICourtRepository courts,
    IImageStore store,
    IJobQueue jobs,
    ITenantContext tenant,
    ILogger<ImageService> logger)
{
    public const string DeleteJobType = "image.delete";
    private const int DeleteAttempts = 8;

    public async Task<ImageResponse> UploadAsync(ImageOwner owner, Guid? ownerId, byte[] content, CancellationToken token)
    {
        await EnsureOwnerAsync(owner, ownerId, token);
        var info = Inspect(content);
        var existing = await images.OfOwnerAsync(owner, ownerId, token);
        if (owner == ImageOwner.Instructor)
            existing = await ReplaceInstructorPhotoAsync(existing);
        if (existing.Count >= ImageRules.LimitFor(owner))
            throw DomainException.Conflict("IMAGE_LIMIT", $"Se permiten hasta {ImageRules.LimitFor(owner)} fotos aquí.");

        var businessId = tenant.BusinessId ?? throw new InvalidOperationException("A tenant is required.");
        var folder = $"/{businessId:N}/{owner.ToString().ToLowerInvariant()}";
        var file = await store.UploadAsync(content, $"{Guid.NewGuid():N}{info.Extension}", folder, token);
        var image = new StoredImage
        {
            Owner = owner,
            OwnerId = ownerId,
            Position = existing.Count == 0 ? 1 : existing.Max(i => i.Position) + 1,
            FileId = file.FileId,
            FilePath = file.FilePath,
            Width = info.Width,
            Height = info.Height
        };
        images.Add(image);
        await images.SaveAsync(token);
        logger.LogInformation("Image {ImageId} uploaded for {Owner}", image.Id, owner);
        return Describe(image);
    }

    public async Task DeleteAsync(Guid id, CancellationToken token)
    {
        var image = await images.FindAsync(id, token)
            ?? throw DomainException.NotFound("IMAGE_NOT_FOUND", "La foto no existe.");
        if (image.Owner == ImageOwner.Instructor && image.OwnerId is { } instructorId && await images.InstructorActiveAsync(instructorId, token))
            throw DomainException.Conflict("PHOTO_REQUIRED", "Un profe activo necesita foto: súbela de nuevo para reemplazarla o desactívalo.");
        images.Remove(image);
        jobs.Enqueue(DeleteJobType, new DeleteRemoteImage(image.FileId), TimeSpan.Zero, DeleteAttempts);
        await images.SaveAsync(token);
    }

    private Task<List<StoredImage>> ReplaceInstructorPhotoAsync(List<StoredImage> existing)
    {
        foreach (var old in existing)
        {
            images.Remove(old);
            jobs.Enqueue(DeleteJobType, new DeleteRemoteImage(old.FileId), TimeSpan.Zero, DeleteAttempts);
        }

        return Task.FromResult(new List<StoredImage>());
    }

    public async Task ReorderAsync(ImageOwner owner, Guid? ownerId, IReadOnlyList<Guid> ids, CancellationToken token)
    {
        var existing = await images.OfOwnerAsync(owner, ownerId, token);
        if (ids.Count != existing.Count || ids.Distinct().Count() != ids.Count || existing.Any(i => !ids.Contains(i.Id)))
            throw new DomainException("INVALID_ORDER", "La lista de fotos no coincide con las fotos actuales.");
        for (var position = 0; position < ids.Count; position++)
            existing.Single(i => i.Id == ids[position]).Position = position + 1;
        await images.SaveAsync(token);
    }

    public async Task<List<ImageResponse>> OfOwnerAsync(ImageOwner owner, Guid? ownerId, CancellationToken token) =>
        (await images.OfOwnerAsync(owner, ownerId, token)).Select(Describe).ToList();

    public ImageResponse Describe(StoredImage image) => new(
        image.Id, image.Position, store.UrlFor(image.FilePath, 400), store.UrlFor(image.FilePath, 800), store.UrlFor(image.FilePath, 1600));

    private async Task EnsureOwnerAsync(ImageOwner owner, Guid? ownerId, CancellationToken token)
    {
        if (owner == ImageOwner.Center && ownerId is not null)
            throw new DomainException("INVALID_OWNER", "Las fotos del centro no llevan dueño.");
        if (owner == ImageOwner.Court && (ownerId is null || await courts.FindActiveAsync(ownerId.Value, token) is null))
            throw DomainException.NotFound("COURT_NOT_FOUND", "La cancha no existe.");
        if (owner == ImageOwner.Instructor && (ownerId is null || !await images.InstructorExistsAsync(ownerId.Value, token)))
            throw DomainException.NotFound("INSTRUCTOR_NOT_FOUND", "El profe no existe.");
    }

    private static ImageInfo Inspect(byte[] content)
    {
        if (content.Length == 0)
            throw new DomainException("IMAGE_INVALID", "La foto está vacía.");
        if (content.Length > ImageRules.MaxBytes)
            throw new DomainException("IMAGE_TOO_LARGE", "La foto supera los 5 MB.");
        var info = ImageProbe.Read(content)
            ?? throw new DomainException("IMAGE_INVALID", "Usa una imagen JPG, PNG o WebP.");
        if (info.Width > ImageRules.MaxDimension || info.Height > ImageRules.MaxDimension)
            throw new DomainException("IMAGE_TOO_LARGE", $"La foto no puede superar {ImageRules.MaxDimension} píxeles por lado.");
        return info;
    }
}

public class DeleteRemoteImageJob(IImageStore store) : IJobHandler
{
    public string Type => ImageService.DeleteJobType;

    public Task HandleAsync(string payload, CancellationToken token) =>
        store.DeleteAsync(JsonSerializer.Deserialize<DeleteRemoteImage>(payload)!.FileId, token);
}
