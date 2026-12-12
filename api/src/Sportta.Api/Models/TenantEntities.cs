namespace Sportta.Api.Models;

public interface ITenantOwned
{
    Guid BusinessId { get; set; }
}

public abstract class TenantEntity : ITenantOwned
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid BusinessId { get; set; }
}

public class Employee : TenantEntity
{
    public required string FullName { get; set; }
    public required string Username { get; set; }
    public required string PasswordHash { get; set; }
    public EmployeeRole Role { get; set; }
    public bool IsActive { get; set; } = true;
}

public class PaymentPolicy : TenantEntity
{
    public required string Name { get; set; }
    public int AdvancePercentage { get; set; }
    public bool IsActive { get; set; } = true;
}

public class Court : TenantEntity
{
    public required string Name { get; set; }
    public required string Category { get; set; }
    public int PricePerHour { get; set; }
    public Guid? PaymentPolicyId { get; set; }
    public PaymentPolicy? PaymentPolicy { get; set; }
    public bool IsActive { get; set; } = true;
}

public class Customer : TenantEntity
{
    private string _fullName = "";
    private string _phone = "";

    public required string FullName
    {
        get => _fullName;
        set
        {
            _fullName = value;
            SearchText = Describe();
        }
    }

    public required string Phone
    {
        get => _phone;
        set
        {
            _phone = value;
            SearchText = Describe();
        }
    }

    public string SearchText { get; private set; } = "";

    private string Describe() => TextNormalizer.Normalize($"{_fullName} {_phone}");
}

public class Booking : TenantEntity
{
    public Guid CourtId { get; set; }
    public Court? Court { get; set; }
    public Guid CustomerId { get; set; }
    public Customer? Customer { get; set; }
    public DateOnly Date { get; set; }
    public int StartHour { get; set; }
    public int EndHour { get; set; }
    public BookingStatus Status { get; set; } = BookingStatus.Pending;
    public BookingSource Source { get; set; }
    public int TotalPrice { get; set; }
    public DateTimeOffset? HoldExpiresAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class BookingPayment : TenantEntity
{
    public Guid BookingId { get; set; }
    public Booking? Booking { get; set; }
    public required string Reference { get; set; }
    public string? Qr { get; set; }
    public string? BrebKey { get; set; }
    public int Amount { get; set; }
    public PaymentMethod Method { get; set; }
    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;
    public DateTimeOffset? PaidAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class WeeklySchedule : TenantEntity
{
    public DayOfWeek Weekday { get; set; }
    public bool IsActive { get; set; }
    public TimeOnly OpensAt { get; set; }
    public TimeOnly ClosesAt { get; set; }
}

public class AvailabilityException : TenantEntity
{
    public DateOnly Date { get; set; }
    public TimeOnly? StartsAt { get; set; }
    public TimeOnly? EndsAt { get; set; }
}

public class Rate : TenantEntity
{
    public DayOfWeek? Weekday { get; set; }
    public DateOnly? Date { get; set; }
    public TimeOnly? StartsAt { get; set; }
    public TimeOnly? EndsAt { get; set; }
    public int PricePerHour { get; set; }
}

public class PaymentGatewayConfig : TenantEntity
{
    public required string Email { get; set; }
    public required string EncryptedPassword { get; set; }
    public required string WebhookKeyHash { get; set; }
}

public class PublicProfile : TenantEntity
{
    public required string Slug { get; set; }
    public string? City { get; set; }
    public string? CitySlug { get; set; }
    public string? Department { get; set; }
    public string? Address { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public string? Description { get; set; }
    public string Sports { get; set; } = "";
    public string SportKeys { get; set; } = "";
    public string SearchText { get; set; } = "";
    public string? Whatsapp { get; set; }
    public bool IsListed { get; set; }
    public ListingStatus Status { get; set; } = ListingStatus.Draft;
    public string? RejectionReason { get; set; }
    public DateTimeOffset? SubmittedAt { get; set; }
    public DateTimeOffset? PublishedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
    public List<ProfilePhoto> Photos { get; set; } = [];
}

public class ProfilePhoto : TenantEntity
{
    public Guid ProfileId { get; set; }
    public PublicProfile? Profile { get; set; }
    public required string Key { get; set; }
    public int Position { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class AuditEvent : TenantEntity
{
    public Guid? EmployeeId { get; set; }
    public required string Action { get; set; }
    public required string EntityType { get; set; }
    public Guid? EntityId { get; set; }
    public string? Detail { get; set; }
    public string? CorrelationId { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class CashMovement : TenantEntity
{
    public DateOnly Date { get; set; }
    private string _concept = "";

    public required string Concept
    {
        get => _concept;
        set
        {
            _concept = value;
            SearchText = TextNormalizer.Normalize(value);
        }
    }

    public string SearchText { get; private set; } = "";
    public MovementType Type { get; set; }
    public MovementCategory Category { get; set; }
    public PaymentMethod Method { get; set; }
    public int Amount { get; set; }
    public MovementSource Source { get; set; }
    public Guid? BookingPaymentId { get; set; }
    public BookingPayment? BookingPayment { get; set; }
    public DateTimeOffset? VoidedAt { get; set; }
    public string? VoidReason { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
