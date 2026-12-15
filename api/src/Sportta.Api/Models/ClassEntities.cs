namespace Sportta.Api.Models;

public enum ClassKind { Individual, Group }

public enum ClassSessionStatus { Open, Cancelled }

public enum EnrollmentStatus { Held, Confirmed, Cancelled }

public static class ClassRules
{
    public const int MinGroupCapacity = 2;
    public const int MaxGroupCapacity = 12;
    public const int MaxBioLength = 240;
    public static readonly TimeSpan SeatHold = TimeSpan.FromMinutes(20);
    public static readonly TimeSpan ExpiryGrace = TimeSpan.FromMinutes(1);

    public static int CapacityFor(ClassKind kind, int requested) => kind == ClassKind.Individual ? 1 : requested;

    public static bool IsValidCapacity(ClassKind kind, int capacity) =>
        kind == ClassKind.Individual ? capacity == 1 : capacity is >= MinGroupCapacity and <= MaxGroupCapacity;

    public static int Advance(int price, int percentage, int minimumCharge, int maximumCharge)
    {
        if (percentage <= 0)
            return 0;
        var advance = (int)Math.Ceiling(price * (long)percentage / 100m);
        if (advance < minimumCharge)
            advance = price >= minimumCharge ? minimumCharge : 0;
        return advance > maximumCharge ? maximumCharge : advance;
    }
}

public class Instructor : TenantEntity
{
    public required string Name { get; set; }
    public string Bio { get; set; } = "";
    public required string Category { get; set; }
    public bool IsActive { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class InstructorAvailability : TenantEntity
{
    public Guid InstructorId { get; set; }
    public DayOfWeek Weekday { get; set; }
    public int StartHour { get; set; }
    public int EndHour { get; set; }
}

public class InstructorDayOff : TenantEntity
{
    public Guid InstructorId { get; set; }
    public DateOnly Date { get; set; }
}

public class ClassOffer : TenantEntity
{
    public Guid InstructorId { get; set; }
    public ClassKind Kind { get; set; }
    public int Price { get; set; }
    public int Capacity { get; set; } = 1;
    public bool IsActive { get; set; } = true;
}

public class ClassSession : TenantEntity
{
    public Guid InstructorId { get; set; }
    public Guid OfferId { get; set; }
    public Guid CourtId { get; set; }
    public Guid BookingId { get; set; }
    public DateOnly Date { get; set; }
    public int StartHour { get; set; }
    public int EndHour { get; set; }
    public ClassKind Kind { get; set; }
    public int Capacity { get; set; }
    public ClassSessionStatus Status { get; set; } = ClassSessionStatus.Open;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

public class ClassEnrollment : TenantEntity
{
    public Guid SessionId { get; set; }
    public Guid CustomerId { get; set; }
    public Guid? PaymentId { get; set; }
    public int SeatPrice { get; set; }
    public EnrollmentStatus Status { get; set; } = EnrollmentStatus.Confirmed;
    public DateTimeOffset? HoldExpiresAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public bool IsActiveAt(DateTimeOffset now) =>
        Status == EnrollmentStatus.Confirmed || Status == EnrollmentStatus.Held && HoldExpiresAt > now;
}
