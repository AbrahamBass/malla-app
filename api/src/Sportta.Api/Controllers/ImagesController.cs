using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/images")]
[Authorize(Roles = nameof(EmployeeRole.Admin))]
public class ImagesController(ImageService images) : ControllerBase
{
    private const int RequestLimit = ImageRules.MaxBytes + 512 * 1024;

    [HttpPost]
    [RequestSizeLimit(RequestLimit)]
    public async Task<IActionResult> Upload(
        [FromForm] IFormFile? file, [FromForm] string? ownerType, [FromForm] Guid? ownerId, CancellationToken token)
    {
        if (file is null || !Enum.TryParse<ImageOwner>(ownerType, true, out var owner))
            throw new DomainException("IMAGE_INVALID", "Falta la foto o el tipo de foto.");
        if (file.Length > ImageRules.MaxBytes)
            throw new DomainException("IMAGE_TOO_LARGE", "La foto supera los 5 MB.");
        await using var stream = file.OpenReadStream();
        using var buffer = new MemoryStream();
        await stream.CopyToAsync(buffer, token);
        var created = await images.UploadAsync(owner, ownerId, buffer.ToArray(), token);
        return StatusCode(StatusCodes.Status201Created, created);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken token)
    {
        await images.DeleteAsync(id, token);
        return NoContent();
    }

    [HttpPut("order")]
    public async Task<IActionResult> Reorder(ImageOrderRequest request, CancellationToken token)
    {
        await images.ReorderAsync(request.OwnerType, request.OwnerId, request.Ids, token);
        return NoContent();
    }
}
