using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class AuthService(
    IAccountRepository accounts,
    ISubscriptionRepository subscriptions,
    SubscriptionSettings pricing,
    TimeProvider clock,
    ITenantContext tenant,
    Passwords passwords,
    AccessTokens tokens,
    ILogger<AuthService> logger)
{
    public async Task<SignupResponse> SignUpAsync(SignupRequest request, CancellationToken token)
    {
        var username = Normalize(request.Username);
        if (await accounts.UsernameExistsAsync(username, token))
            throw DomainException.Conflict("USERNAME_TAKEN", "El usuario ya existe.");

        var secret = AgentSecrets.Create();
        var business = new Business { Name = request.BusinessName.Trim(), AgentTokenHash = secret.Hash, AgentTokenPrefix = secret.Prefix };
        var owner = new Employee
        {
            FullName = request.FullName.Trim(),
            Username = username,
            PasswordHash = passwords.Hash(request.Password),
            Role = EmployeeRole.Admin
        };
        tenant.Use(business.Id);
        accounts.Add(business, owner);
        subscriptions.Add(Subscription.StartTrial(business.Id, clock.GetUtcNow(), pricing.MonthlyPrice));
        subscriptions.Record(new SubscriptionEvent { BusinessId = business.Id, Type = SubscriptionEventTypes.TrialStarted, Actor = "platform", OccurredAt = clock.GetUtcNow() });
        await accounts.SaveAsync(token);
        logger.LogInformation("Business {BusinessId} signed up with owner {EmployeeId}", business.Id, owner.Id);
        return new SignupResponse(business.Id, secret.Token);
    }

    public async Task<LoginResponse> SignInAsync(LoginRequest request, CancellationToken token)
    {
        var employee = await accounts.FindForSignInAsync(Normalize(request.Username), token);
        if (!passwords.Matches(employee?.PasswordHash, request.Password) || employee is null)
            throw new DomainException("INVALID_CREDENTIALS", "Usuario o contraseña incorrectos.", StatusCodes.Status401Unauthorized);

        tenant.Use(employee.BusinessId);
        var user = await DescribeAsync(employee, token);
        var issued = tokens.Issue(employee);
        logger.LogInformation("Employee {EmployeeId} signed in", employee.Id);
        return new LoginResponse(issued.Value, issued.ExpiresAt, user);
    }

    public async Task<UserResponse> ProfileAsync(Guid employeeId, CancellationToken token)
    {
        var employee = await accounts.FindEmployeeAsync(employeeId, token)
            ?? throw DomainException.NotFound("EMPLOYEE_NOT_FOUND", "El empleado no existe.");
        return await DescribeAsync(employee, token);
    }

    private async Task<UserResponse> DescribeAsync(Employee employee, CancellationToken token)
    {
        var business = await accounts.FindBusinessAsync(employee.BusinessId, token)
            ?? throw DomainException.NotFound("BUSINESS_NOT_FOUND", "El negocio no existe.");
        return new UserResponse(employee.FullName, employee.Username, employee.Role.ToString(), business.Name);
    }

    private static string Normalize(string username) => username.Trim().ToLowerInvariant();
}
