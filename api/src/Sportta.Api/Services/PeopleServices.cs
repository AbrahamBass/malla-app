using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class PaymentPolicyService(IPaymentPolicyRepository policies)
{
    public async Task<List<PaymentPolicyResponse>> ListAsync(CancellationToken token) =>
        [.. (await policies.ListActiveAsync(token)).Select(ToResponse)];

    public async Task<PaymentPolicyResponse> CreateAsync(PaymentPolicyRequest request, CancellationToken token)
    {
        var policy = new PaymentPolicy { Name = request.Name.Trim(), AdvancePercentage = request.Percentage };
        policies.Add(policy);
        await policies.SaveAsync(token);
        return ToResponse(policy);
    }

    public async Task DeactivateAsync(Guid id, CancellationToken token)
    {
        var policy = await policies.FindActiveAsync(id, token)
            ?? throw DomainException.NotFound("POLICY_NOT_FOUND", "La política de pago no existe.");
        if (await policies.IsUsedAsync(id, token))
            throw DomainException.Conflict("POLICY_IN_USE", "Hay canchas que usan esta política.");
        policy.IsActive = false;
        await policies.SaveAsync(token);
    }

    private static PaymentPolicyResponse ToResponse(PaymentPolicy policy) =>
        new(policy.Id, policy.Name, policy.AdvancePercentage);
}

public class EmployeeService(IEmployeeRepository employees, Passwords passwords)
{
    public async Task<List<EmployeeResponse>> ListAsync(CancellationToken token) =>
        [.. (await employees.ListActiveAsync(token)).Select(ToResponse)];

    public async Task<EmployeeResponse> CreateAsync(EmployeeRequest request, CancellationToken token)
    {
        var username = await ClaimUsernameAsync(request.Username, null, token);
        var employee = new Employee
        {
            FullName = request.FullName.Trim(),
            Username = username,
            PasswordHash = passwords.Hash(request.Password),
            Role = Enum.Parse<EmployeeRole>(request.Role)
        };
        employees.Add(employee);
        await employees.SaveAsync(token);
        return ToResponse(employee);
    }

    public async Task UpdateProfileAsync(Guid id, ProfileRequest request, CancellationToken token)
    {
        var employee = await GetAsync(id, token);
        employee.Username = await ClaimUsernameAsync(request.Username, id, token);
        employee.FullName = request.FullName.Trim();
        await employees.SaveAsync(token);
    }

    public async Task DeactivateAsync(Guid id, Guid requestedBy, CancellationToken token)
    {
        if (id == requestedBy)
            throw DomainException.Conflict("CANNOT_REMOVE_YOURSELF", "No puedes eliminar tu propio usuario.");
        var employee = await GetAsync(id, token);
        employee.IsActive = false;
        await employees.SaveAsync(token);
    }

    private async Task<Employee> GetAsync(Guid id, CancellationToken token) =>
        await employees.FindActiveAsync(id, token)
            ?? throw DomainException.NotFound("EMPLOYEE_NOT_FOUND", "El empleado no existe.");

    private async Task<string> ClaimUsernameAsync(string requested, Guid? owner, CancellationToken token)
    {
        var username = requested.Trim().ToLowerInvariant();
        if (await employees.UsernameTakenAsync(username, owner, token))
            throw DomainException.Conflict("USERNAME_TAKEN", "El usuario ya existe.");
        return username;
    }

    private static EmployeeResponse ToResponse(Employee employee) =>
        new(employee.Id, employee.FullName, employee.Username, employee.Role.ToString());
}
