using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface IImageRepository
{
    Task<List<StoredImage>> OfOwnerAsync(ImageOwner owner, Guid? ownerId, CancellationToken token);
    Task<List<StoredImage>> OfOwnersAsync(ImageOwner owner, CancellationToken token);
    Task<StoredImage?> FindAsync(Guid id, CancellationToken token);
    Task<bool> InstructorExistsAsync(Guid id, CancellationToken token);
    Task<bool> InstructorActiveAsync(Guid id, CancellationToken token);
    void Add(StoredImage image);
    void Remove(StoredImage image);
    Task SaveAsync(CancellationToken token);
}

public class ImageRepository(AppDbContext db) : IImageRepository
{
    public Task<List<StoredImage>> OfOwnerAsync(ImageOwner owner, Guid? ownerId, CancellationToken token) =>
        db.StoredImages.Where(i => i.Owner == owner && i.OwnerId == ownerId).OrderBy(i => i.Position).ToListAsync(token);

    public Task<List<StoredImage>> OfOwnersAsync(ImageOwner owner, CancellationToken token) =>
        db.StoredImages.AsNoTracking().Where(i => i.Owner == owner).OrderBy(i => i.Position).ToListAsync(token);

    public Task<StoredImage?> FindAsync(Guid id, CancellationToken token) =>
        db.StoredImages.FirstOrDefaultAsync(i => i.Id == id, token);

    public Task<bool> InstructorExistsAsync(Guid id, CancellationToken token) =>
        db.Instructors.AnyAsync(i => i.Id == id, token);

    public Task<bool> InstructorActiveAsync(Guid id, CancellationToken token) =>
        db.Instructors.AnyAsync(i => i.Id == id && i.IsActive, token);

    public void Add(StoredImage image) => db.StoredImages.Add(image);

    public void Remove(StoredImage image) => db.StoredImages.Remove(image);

    public Task SaveAsync(CancellationToken token) => db.SaveChangesAsync(token);
}
