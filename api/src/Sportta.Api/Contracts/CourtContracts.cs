using System.ComponentModel.DataAnnotations;

namespace Sportta.Api.Contracts;

public record CourtRequest(
    [Required, StringLength(80)] string Name,
    [Required, StringLength(60)] string Category,
    [Range(1, int.MaxValue)] int PricePerHour,
    Guid? PaymentPolicyId);

public record CourtResponse(Guid Id, string Name, string Category, int PricePerHour, Guid? PaymentPolicyId);
