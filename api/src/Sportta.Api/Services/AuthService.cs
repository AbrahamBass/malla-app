using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class AuthService(
    IAccountRepository accounts,
    ITenantContext tenant,
    Passwords passwords,
    AccessTokens tokens,
    ILogger<AuthService> logger)
{
    private const string PlatformBusinessName = "Plataforma";

    public async Task<LoginResponse> SignInAsync(LoginRequest request, CancellationToken token)
    {
        var username = Normalize(request.Username);
        var employee = await accounts.FindForSignInAsync(username, token);
        if (employee is null)
            return await SignInPlatformAsync(username, request.Password, token);
        if (!passwords.Matches(employee.PasswordHash, request.Password))
            throw InvalidCredentials();

        tenant.Use(employee.BusinessId);
        var user = await DescribeAsync(employee, token);
        var issued = tokens.Issue(employee);
        logger.LogInformation("Employee {EmployeeId} signed in", employee.Id);
        return new LoginResponse(issued.Value, issued.ExpiresAt, user);
    }

    public async Task<UserResponse> ProfileAsync(Guid id, CancellationToken token)
    {
        var employee = await accounts.FindEmployeeAsync(id, token);
        if (employee is not null)
            return await DescribeAsync(employee, token);
        var admin = await accounts.FindPlatformAdminAsync(id, token)
            ?? throw DomainException.NotFound("EMPLOYEE_NOT_FOUND", "El empleado no existe.");
        return Describe(admin);
    }

    public async Task ChangePasswordAsync(Guid id, ChangePasswordRequest request, CancellationToken token)
    {
        var employee = await accounts.FindEmployeeForUpdateAsync(id, token);
        if (employee is not null)
        {
            RequireCurrent(employee.PasswordHash, request);
            employee.PasswordHash = passwords.Hash(request.NewPassword);
            employee.MustChangePassword = false;
        }
        else
        {
            var admin = await accounts.FindPlatformAdminForUpdateAsync(id, token)
                ?? throw DomainException.NotFound("EMPLOYEE_NOT_FOUND", "El empleado no existe.");
            RequireCurrent(admin.PasswordHash, request);
            admin.PasswordHash = passwords.Hash(request.NewPassword);
        }

        await accounts.SaveAsync(token);
        logger.LogInformation("Password changed for {AccountId}", id);
    }

    private async Task<LoginResponse> SignInPlatformAsync(string username, string password, CancellationToken token)
    {
        var admin = await accounts.FindPlatformAdminForSignInAsync(username, token);
        if (!passwords.Matches(admin?.PasswordHash, password) || admin is null)
            throw InvalidCredentials();

        var issued = tokens.Issue(admin);
        logger.LogInformation("Platform admin {AdminId} signed in", admin.Id);
        return new LoginResponse(issued.Value, issued.ExpiresAt, Describe(admin));
    }

    private void RequireCurrent(string hash, ChangePasswordRequest request)
    {
        if (!passwords.Matches(hash, request.CurrentPassword))
            throw new DomainException("INVALID_CREDENTIALS", "La contraseña actual no es correcta.", StatusCodes.Status400BadRequest);
    }

    private async Task<UserResponse> DescribeAsync(Employee employee, CancellationToken token)
    {
        var business = await accounts.FindBusinessAsync(employee.BusinessId, token)
            ?? throw DomainException.NotFound("BUSINESS_NOT_FOUND", "El negocio no existe.");
        return new UserResponse(employee.FullName, employee.Username, employee.Role.ToString(), business.Name, employee.MustChangePassword);
    }

    private static UserResponse Describe(PlatformAdmin admin) =>
        new(admin.FullName, admin.Username, AppClaims.PlatformRole, PlatformBusinessName, false);

    private static DomainException InvalidCredentials() =>
        new("INVALID_CREDENTIALS", "Usuario o contraseña incorrectos.", StatusCodes.Status401Unauthorized);

    private static string Normalize(string username) => username.Trim().ToLowerInvariant();
}
