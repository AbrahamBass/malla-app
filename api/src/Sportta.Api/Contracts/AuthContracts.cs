using System.ComponentModel.DataAnnotations;

namespace Sportta.Api.Contracts;

public record SignupRequest(
    [Required, StringLength(120)] string BusinessName,
    [Required, StringLength(120)] string FullName,
    [Required, RegularExpression("^[A-Za-z0-9._-]{3,60}$")] string Username,
    [Required, StringLength(100, MinimumLength = 8)] string Password);

public record SignupResponse(Guid BusinessId, string AgentToken);

public record LoginRequest(
    [Required, StringLength(60)] string Username,
    [Required, StringLength(100)] string Password);

public record UserResponse(string FullName, string Username, string Role, string BusinessName);

public record LoginResponse(string AccessToken, DateTimeOffset ExpiresAt, UserResponse User);

public record AgentTokenStatusResponse(string? Prefix);

public record AgentTokenResponse(string Token, string Prefix);

public record AgentProfileResponse(Guid BusinessId, string BusinessName, string TimeZone);
