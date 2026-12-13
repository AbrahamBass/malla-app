using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Sportta.Api.Models;

namespace Sportta.Api.Infrastructure.Auth;

public class Passwords
{
    private static readonly object User = new();
    private readonly PasswordHasher<object> _hasher = new();
    private readonly Lazy<string> _decoy;

    public Passwords() => _decoy = new Lazy<string>(() => Hash(Guid.NewGuid().ToString()));

    public string Hash(string password) => _hasher.HashPassword(User, password);

    public bool Matches(string? hash, string password)
    {
        var result = _hasher.VerifyHashedPassword(User, hash ?? _decoy.Value, password);
        return hash is not null && result != PasswordVerificationResult.Failed;
    }
}

public record IssuedToken(string Value, DateTimeOffset ExpiresAt);

public class AccessTokens(IConfiguration configuration, TimeProvider clock)
{
    private static readonly TimeSpan Lifetime = TimeSpan.FromHours(8);

    public IssuedToken Issue(Employee employee) =>
        Issue(
        [
            new Claim(AppClaims.Subject, employee.Id.ToString()),
            new Claim(AppClaims.BusinessId, employee.BusinessId.ToString()),
            new Claim(AppClaims.Role, employee.Role.ToString())
        ]);

    public IssuedToken Issue(PlatformAdmin admin) =>
        Issue(
        [
            new Claim(AppClaims.Subject, admin.Id.ToString()),
            new Claim(AppClaims.Role, AppClaims.PlatformRole)
        ]);

    private IssuedToken Issue(Claim[] claims)
    {
        var now = clock.GetUtcNow();
        var expiresAt = now.Add(Lifetime);
        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = configuration["Jwt:Issuer"],
            Audience = configuration["Jwt:Audience"],
            IssuedAt = now.UtcDateTime,
            NotBefore = now.UtcDateTime,
            Expires = expiresAt.UtcDateTime,
            Subject = new ClaimsIdentity(claims),
            SigningCredentials = new SigningCredentials(AuthSetup.SigningKey(configuration), SecurityAlgorithms.HmacSha256)
        };
        return new IssuedToken(new JsonWebTokenHandler().CreateToken(descriptor), expiresAt);
    }
}

public record AgentSecret(string Token, string Hash, string Prefix);

public static class AgentSecrets
{
    public const string Marker = "spk_";
    private const int RandomBytes = 32;
    private const int PrefixLength = 12;

    public static AgentSecret Create()
    {
        var token = Marker + Base64UrlEncoder.Encode(RandomNumberGenerator.GetBytes(RandomBytes));
        return new AgentSecret(token, HashOf(token), token[..PrefixLength]);
    }

    public static string HashOf(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
