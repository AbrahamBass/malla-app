using System.ComponentModel.DataAnnotations;

namespace Sportta.Api.Contracts;

public record AuditQuery(
    DateOnly? From,
    DateOnly? To,
    [StringLength(60)] string? Action,
    [StringLength(40)] string? EntityType,
    Guid? EntityId,
    Guid? EmployeeId,
    [Range(1, 100_000)] int Page = 1,
    [Range(1, 100)] int PageSize = 20);

public record AuditEventResponse(
    Guid Id,
    DateTimeOffset CreatedAt,
    string Action,
    string EntityType,
    Guid? EntityId,
    string? Detail,
    Guid? EmployeeId,
    string? EmployeeName,
    string? CorrelationId);

public record AuditPageResponse(IReadOnlyList<AuditEventResponse> Items, int Total);
