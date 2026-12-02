using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class CourtService(ICourtRepository courts)
{
    public async Task<List<CourtResponse>> ListAsync(CancellationToken token) =>
        [.. (await courts.ListActiveAsync(token)).Select(ToResponse)];

    public async Task<CourtResponse> CreateAsync(CourtRequest request, CancellationToken token)
    {
        await EnsurePolicyAsync(request.PaymentPolicyId, token);
        var court = new Court { Name = request.Name.Trim(), Category = request.Category.Trim() };
        Apply(court, request);
        courts.Add(court);
        await courts.SaveAsync(token);
        return ToResponse(court);
    }

    public async Task<CourtResponse> UpdateAsync(Guid id, CourtRequest request, CancellationToken token)
    {
        var court = await GetAsync(id, token);
        await EnsurePolicyAsync(request.PaymentPolicyId, token);
        Apply(court, request);
        await courts.SaveAsync(token);
        return ToResponse(court);
    }

    public async Task DeactivateAsync(Guid id, CancellationToken token)
    {
        var court = await GetAsync(id, token);
        court.IsActive = false;
        await courts.SaveAsync(token);
    }

    private async Task<Court> GetAsync(Guid id, CancellationToken token) =>
        await courts.FindActiveAsync(id, token) ?? throw DomainException.NotFound("COURT_NOT_FOUND", "La cancha no existe.");

    private async Task EnsurePolicyAsync(Guid? policyId, CancellationToken token)
    {
        if (policyId is { } id && !await courts.PaymentPolicyExistsAsync(id, token))
            throw DomainException.NotFound("POLICY_NOT_FOUND", "La política de pago no existe.");
    }

    private static void Apply(Court court, CourtRequest request)
    {
        court.Name = request.Name.Trim();
        court.Category = request.Category.Trim();
        court.PricePerHour = request.PricePerHour;
        court.PaymentPolicyId = request.PaymentPolicyId;
    }

    private static CourtResponse ToResponse(Court court) =>
        new(court.Id, court.Name, court.Category, court.PricePerHour, court.PaymentPolicyId);
}
