using System.ComponentModel.DataAnnotations;

namespace Sportta.Api.Contracts;

public record ChangePasswordRequest(
    [Required, StringLength(100)] string CurrentPassword,
    [Required, StringLength(100, MinimumLength = 8)] string NewPassword);

public record LoginRequest(
    [Required, StringLength(60)] string Username,
    [Required, StringLength(100)] string Password);

public record UserResponse(string FullName, string Username, string Role, string BusinessName, bool MustChangePassword);

public record LoginResponse(string AccessToken, DateTimeOffset ExpiresAt, UserResponse User);

public record AgentTokenStatusResponse(string? Prefix);

public record AgentTokenResponse(string Token, string Prefix);

public record AgentProfileResponse(Guid BusinessId, string BusinessName, string TimeZone);
