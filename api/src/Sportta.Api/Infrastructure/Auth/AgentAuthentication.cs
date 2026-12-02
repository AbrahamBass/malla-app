using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;
using Sportta.Api.Repositories;

namespace Sportta.Api.Infrastructure.Auth;

public class AgentAuthentication(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory loggers,
    UrlEncoder encoder,
    IAccountRepository accounts) : AuthenticationHandler<AuthenticationSchemeOptions>(options, loggers, encoder)
{
    public const string SchemeName = "AgentToken";
    public const string Policy = "Agent";
    public const string Header = "X-Agent-Token";

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var token = Request.Headers[Header].ToString();
        if (!token.StartsWith(AgentSecrets.Marker, StringComparison.Ordinal))
            return AuthenticateResult.NoResult();

        var business = await accounts.FindBusinessByAgentTokenAsync(AgentSecrets.HashOf(token), Context.RequestAborted);
        if (business is null)
            return AuthenticateResult.Fail("Unknown agent token.");

        var identity = new ClaimsIdentity([new Claim(AppClaims.BusinessId, business.Id.ToString())], SchemeName);
        return AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), SchemeName));
    }
}
