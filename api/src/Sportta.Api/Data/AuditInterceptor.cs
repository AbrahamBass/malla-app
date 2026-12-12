using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Sportta.Api.Infrastructure;
using Sportta.Api.Models;

namespace Sportta.Api.Data;

public class AuditInterceptor(IHttpContextAccessor accessor) : SaveChangesInterceptor
{
    private const int MaxDetailLength = 300;

    private static readonly HashSet<Type> Audited =
    [
        typeof(Business), typeof(Employee), typeof(PaymentPolicy), typeof(Court), typeof(Customer), typeof(Booking),
        typeof(BookingPayment), typeof(WeeklySchedule), typeof(AvailabilityException), typeof(Rate),
        typeof(CashMovement), typeof(PaymentGatewayConfig), typeof(PublicProfile), typeof(ProfilePhoto)
    ];

    private static readonly HashSet<string> Readable =
    [
        "Status", "Method", "Amount", "Type", "Category", "Source", "TotalPrice", "Date", "StartHour", "EndHour",
        "PricePerHour", "IsActive", "Role", "Weekday", "AdvancePercentage", "MaxDaysAhead", "IsListed", "Position"
    ];

    private static readonly HashSet<string> Hidden =
    [
        "PasswordHash", "EncryptedPassword", "WebhookKeyHash", "SearchText", "Qr", "BrebKey", "AgentTokenHash",
        "AgentTokenPrefix", "AgentWebhookSecret", "SearchText", "SportKeys", "Id", "BusinessId"
    ];

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
    {
        Record(eventData.Context);
        return ValueTask.FromResult(result);
    }

    public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
    {
        Record(eventData.Context);
        return result;
    }

    private void Record(DbContext? context)
    {
        if (context is null)
            return;
        var http = accessor.HttpContext;
        var employeeId = Guid.TryParse(http?.User.FindFirst(AppClaims.Subject)?.Value, out var id) ? id : (Guid?)null;
        var changes = context.ChangeTracker.Entries()
            .Where(entry => Audited.Contains(entry.Entity.GetType())
                && entry.State is EntityState.Added or EntityState.Modified or EntityState.Deleted)
            .ToList();
        foreach (var entry in changes)
        {
            var businessId = BusinessOf(entry);
            if (businessId == Guid.Empty)
                continue;
            context.Add(new AuditEvent
            {
                BusinessId = businessId,
                EmployeeId = employeeId,
                Action = $"{entry.Entity.GetType().Name}.{Verb(entry.State)}",
                EntityType = entry.Entity.GetType().Name,
                EntityId = entry.Property("Id").CurrentValue as Guid?,
                Detail = Describe(entry),
                CorrelationId = http?.TraceIdentifier
            });
        }
    }

    private static Guid BusinessOf(EntityEntry entry) =>
        entry.Entity switch
        {
            Business business => business.Id,
            ITenantOwned owned => owned.BusinessId,
            _ => Guid.Empty
        };

    private static string Verb(EntityState state) => state switch
    {
        EntityState.Added => "created",
        EntityState.Deleted => "deleted",
        _ => "updated"
    };

    private static string? Describe(EntityEntry entry)
    {
        var parts = entry.State switch
        {
            EntityState.Added => entry.Properties.Where(p => Readable.Contains(p.Metadata.Name))
                .Select(p => $"{p.Metadata.Name}={Format(p.CurrentValue)}"),
            EntityState.Modified => entry.Properties.Where(p => p.IsModified && !Hidden.Contains(p.Metadata.Name))
                .Select(ChangeOf),
            _ => []
        };
        var detail = string.Join(", ", parts);
        if (detail.Length == 0)
            return null;
        return detail.Length <= MaxDetailLength ? detail : detail[..MaxDetailLength];
    }

    private static string ChangeOf(PropertyEntry property) =>
        Readable.Contains(property.Metadata.Name)
            ? $"{property.Metadata.Name}: {Format(property.OriginalValue)} -> {Format(property.CurrentValue)}"
            : property.Metadata.Name;

    private static string Format(object? value) => value?.ToString() ?? "null";
}
