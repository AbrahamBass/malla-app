using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(AuthService auth, EmployeeService employees) : ControllerBase
{
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting(AuthSetup.RateLimit)]
    public Task<LoginResponse> SignIn(LoginRequest request, CancellationToken token) =>
        auth.SignInAsync(request, token);

    [HttpGet("me")]
    public async Task<ActionResult<UserResponse>> Profile(CancellationToken token) =>
        Guid.TryParse(User.FindFirst(AppClaims.Subject)?.Value, out var id)
            ? await auth.ProfileAsync(id, token)
            : Unauthorized();

    [HttpPut("me")]
    public async Task<ActionResult<UserResponse>> UpdateProfile(ProfileRequest request, CancellationToken token)
    {
        if (!Guid.TryParse(User.FindFirst(AppClaims.Subject)?.Value, out var id))
            return Unauthorized();
        await employees.UpdateProfileAsync(id, request, token);
        return await auth.ProfileAsync(id, token);
    }

    [HttpPost("password")]
    [EnableRateLimiting(AuthSetup.RateLimit)]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest request, CancellationToken token)
    {
        if (!Guid.TryParse(User.FindFirst(AppClaims.Subject)?.Value, out var id))
            return Unauthorized();
        await auth.ChangePasswordAsync(id, request, token);
        return NoContent();
    }
}
