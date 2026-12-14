using System.ComponentModel.DataAnnotations;
using Sportta.Api.Models;

namespace Sportta.Api.Contracts;

public record ImageResponse(Guid Id, int Position, string Url400, string Url800, string Url1600);

public record ImageOrderRequest([Required] ImageOwner OwnerType, Guid? OwnerId, [Required] IReadOnlyList<Guid> Ids);
