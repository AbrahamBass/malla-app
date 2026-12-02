using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class AgentTokenService(IAccountRepository accounts, ITenantContext tenant, ILogger<AgentTokenService> logger)
{
    public async Task<AgentTokenStatusResponse> StatusAsync(CancellationToken token) =>
        new((await CurrentAsync(token)).AgentTokenPrefix);

    public async Task<AgentTokenResponse> RegenerateAsync(CancellationToken token)
    {
        var business = await CurrentAsync(token);
        var secret = AgentSecrets.Create();
        business.AgentTokenHash = secret.Hash;
        business.AgentTokenPrefix = secret.Prefix;
        await accounts.SaveAsync(token);
        logger.LogInformation("Agent token replaced for business {BusinessId}", business.Id);
        return new AgentTokenResponse(secret.Token, secret.Prefix);
    }

    public async Task<AgentProfileResponse> ProfileAsync(CancellationToken token)
    {
        var business = await CurrentAsync(token);
        return new AgentProfileResponse(business.Id, business.Name, business.TimeZone);
    }

    private async Task<Business> CurrentAsync(CancellationToken token) =>
        await accounts.FindBusinessAsync(tenant.BusinessId ?? Guid.Empty, token)
            ?? throw DomainException.NotFound("BUSINESS_NOT_FOUND", "El negocio no existe.");
}
