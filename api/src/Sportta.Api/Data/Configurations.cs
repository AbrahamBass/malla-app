using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Sportta.Api.Models;

namespace Sportta.Api.Data;

public class BusinessConfiguration : IEntityTypeConfiguration<Business>
{
    public void Configure(EntityTypeBuilder<Business> builder)
    {
        builder.Property(b => b.Name).HasMaxLength(120);
        builder.Property(b => b.TimeZone).HasMaxLength(60);
        builder.Property(b => b.AgentTokenHash).HasMaxLength(64);
        builder.Property(b => b.AgentTokenPrefix).HasMaxLength(12);
        builder.Property(b => b.AgentWebhookUrl).HasMaxLength(500);
        builder.Property(b => b.AgentWebhookSecret).HasMaxLength(600);
        builder.HasIndex(b => b.AgentTokenHash).IsUnique();
    }
}

public class EmployeeConfiguration : IEntityTypeConfiguration<Employee>
{
    public void Configure(EntityTypeBuilder<Employee> builder)
    {
        builder.Property(e => e.FullName).HasMaxLength(120);
        builder.Property(e => e.Username).HasMaxLength(60);
        builder.Property(e => e.PasswordHash).HasMaxLength(200);
        builder.HasIndex(e => e.Username).IsUnique();
        builder.HasIndex(e => e.BusinessId);
    }
}

public class PaymentPolicyConfiguration : IEntityTypeConfiguration<PaymentPolicy>
{
    public void Configure(EntityTypeBuilder<PaymentPolicy> builder)
    {
        builder.Property(p => p.Name).HasMaxLength(80);
        builder.HasAlternateKey(p => new { p.BusinessId, p.Id });
        builder.ToTable(t => t.HasCheckConstraint("ck_payment_policies_percentage", "advance_percentage BETWEEN 1 AND 100"));
    }
}

public class CourtConfiguration : IEntityTypeConfiguration<Court>
{
    public void Configure(EntityTypeBuilder<Court> builder)
    {
        builder.Property(c => c.Name).HasMaxLength(80);
        builder.Property(c => c.Category).HasMaxLength(60);
        builder.Property(c => c.ShowOnLanding).HasDefaultValue(true);
        builder.HasAlternateKey(c => new { c.BusinessId, c.Id });
        builder.HasOne(c => c.PaymentPolicy).WithMany()
            .HasForeignKey(c => new { c.BusinessId, c.PaymentPolicyId })
            .HasPrincipalKey(p => new { p.BusinessId, p.Id })
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(c => new { c.BusinessId, c.Name }).IsUnique().HasFilter("is_active");
        builder.ToTable(t => t.HasCheckConstraint("ck_courts_price", "price_per_hour > 0"));
    }
}

public class CustomerConfiguration : IEntityTypeConfiguration<Customer>
{
    public void Configure(EntityTypeBuilder<Customer> builder)
    {
        builder.Property(c => c.FullName).HasMaxLength(120);
        builder.Property(c => c.Phone).HasMaxLength(20);
        builder.Property(c => c.SearchText).HasMaxLength(160);
        builder.HasAlternateKey(c => new { c.BusinessId, c.Id });
        builder.HasIndex(c => new { c.BusinessId, c.Phone }).IsUnique();
    }
}

public class BookingConfiguration : IEntityTypeConfiguration<Booking>
{
    public void Configure(EntityTypeBuilder<Booking> builder)
    {
        builder.HasAlternateKey(b => new { b.BusinessId, b.Id });
        builder.HasOne(b => b.Court).WithMany()
            .HasForeignKey(b => new { b.BusinessId, b.CourtId })
            .HasPrincipalKey(c => new { c.BusinessId, c.Id })
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasOne(b => b.Customer).WithMany()
            .HasForeignKey(b => new { b.BusinessId, b.CustomerId })
            .HasPrincipalKey(c => new { c.BusinessId, c.Id })
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(b => new { b.BusinessId, b.Date, b.CourtId });
        builder.HasIndex(b => new { b.BusinessId, b.CustomerId, b.Date });
        builder.HasIndex(b => b.HoldExpiresAt).HasFilter("status = 'Pending'");
        builder.ToTable(t => t.HasCheckConstraint("ck_bookings_hours", "start_hour >= 0 AND end_hour <= 24 AND end_hour > start_hour"));
    }
}

public class BookingPaymentConfiguration : IEntityTypeConfiguration<BookingPayment>
{
    public void Configure(EntityTypeBuilder<BookingPayment> builder)
    {
        builder.Property(p => p.Reference).HasMaxLength(100);
        builder.Property(p => p.BrebKey).HasMaxLength(100);
        builder.HasAlternateKey(p => new { p.BusinessId, p.Id });
        builder.HasOne(p => p.Booking).WithMany()
            .HasForeignKey(p => new { p.BusinessId, p.BookingId })
            .HasPrincipalKey(b => new { b.BusinessId, b.Id })
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(p => p.Reference).IsUnique();
        builder.ToTable(t => t.HasCheckConstraint("ck_booking_payments_amount", "amount > 0"));
    }
}

public class AuditEventConfiguration : IEntityTypeConfiguration<AuditEvent>
{
    public void Configure(EntityTypeBuilder<AuditEvent> builder)
    {
        builder.Property(e => e.Action).HasMaxLength(60);
        builder.Property(e => e.EntityType).HasMaxLength(40);
        builder.Property(e => e.Detail).HasMaxLength(300);
        builder.Property(e => e.CorrelationId).HasMaxLength(64);
        builder.HasIndex(e => new { e.BusinessId, e.CreatedAt });
        builder.HasIndex(e => new { e.BusinessId, e.EntityType, e.EntityId });
    }
}

public class WeeklyScheduleConfiguration : IEntityTypeConfiguration<WeeklySchedule>
{
    public void Configure(EntityTypeBuilder<WeeklySchedule> builder) =>
        builder.HasIndex(s => new { s.BusinessId, s.Weekday }).IsUnique();
}

public class AvailabilityExceptionConfiguration : IEntityTypeConfiguration<AvailabilityException>
{
    public void Configure(EntityTypeBuilder<AvailabilityException> builder) =>
        builder.HasIndex(e => new { e.BusinessId, e.Date });
}

public class RateConfiguration : IEntityTypeConfiguration<Rate>
{
    public void Configure(EntityTypeBuilder<Rate> builder)
    {
        builder.HasIndex(r => new { r.BusinessId, r.Weekday });
        builder.HasIndex(r => new { r.BusinessId, r.Date });
        builder.ToTable(t => t.HasCheckConstraint("ck_rates_target", "(weekday IS NULL) <> (date IS NULL) AND price_per_hour > 0"));
    }
}

public class CashMovementConfiguration : IEntityTypeConfiguration<CashMovement>
{
    public void Configure(EntityTypeBuilder<CashMovement> builder)
    {
        builder.Property(m => m.Concept).HasMaxLength(80);
        builder.Property(m => m.SearchText).HasMaxLength(80);
        builder.Property(m => m.VoidReason).HasMaxLength(200);
        builder.HasOne(m => m.BookingPayment).WithMany()
            .HasForeignKey(m => new { m.BusinessId, m.BookingPaymentId })
            .HasPrincipalKey(p => new { p.BusinessId, p.Id })
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);
        builder.HasIndex(m => new { m.BusinessId, m.Date });
        builder.HasIndex(m => m.BookingPaymentId).IsUnique();
        builder.ToTable(t => t.HasCheckConstraint("ck_cash_movements_amount", "amount > 0"));
    }
}

public class PaymentGatewayConfigConfiguration : IEntityTypeConfiguration<PaymentGatewayConfig>
{
    public void Configure(EntityTypeBuilder<PaymentGatewayConfig> builder)
    {
        builder.Property(c => c.Email).HasMaxLength(200);
        builder.Property(c => c.EncryptedPassword).HasMaxLength(600);
        builder.Property(c => c.WebhookKeyHash).HasMaxLength(64);
        builder.HasIndex(c => c.BusinessId).IsUnique();
    }
}

public class IdempotencyRecordConfiguration : IEntityTypeConfiguration<IdempotencyRecord>
{
    public void Configure(EntityTypeBuilder<IdempotencyRecord> builder)
    {
        builder.HasKey(r => new { r.Scope, r.Key });
        builder.Property(r => r.Key).HasMaxLength(100);
        builder.Property(r => r.RequestHash).HasMaxLength(64);
        builder.HasIndex(r => r.CreatedAt);
    }
}

public class BackgroundJobConfiguration : IEntityTypeConfiguration<BackgroundJob>
{
    public void Configure(EntityTypeBuilder<BackgroundJob> builder)
    {
        builder.Property(j => j.Type).HasMaxLength(80);
        builder.Property(j => j.LastError).HasMaxLength(1000);
        builder.HasIndex(j => new { j.Status, j.RunAt });
    }
}

public class InstructorConfiguration : IEntityTypeConfiguration<Instructor>
{
    public void Configure(EntityTypeBuilder<Instructor> builder)
    {
        builder.Property(i => i.Name).HasMaxLength(80);
        builder.Property(i => i.Bio).HasMaxLength(ClassRules.MaxBioLength);
        builder.Property(i => i.Category).HasMaxLength(60);
        builder.HasIndex(i => new { i.BusinessId, i.IsActive });
    }
}

public class InstructorAvailabilityConfiguration : IEntityTypeConfiguration<InstructorAvailability>
{
    public void Configure(EntityTypeBuilder<InstructorAvailability> builder)
    {
        builder.HasIndex(a => new { a.BusinessId, a.InstructorId });
        builder.HasOne<Instructor>().WithMany().HasForeignKey(a => a.InstructorId).OnDelete(DeleteBehavior.Cascade);
        builder.ToTable(t => t.HasCheckConstraint("ck_instructor_availability_hours", "start_hour >= 0 AND end_hour <= 24 AND start_hour < end_hour"));
    }
}

public class InstructorDayOffConfiguration : IEntityTypeConfiguration<InstructorDayOff>
{
    public void Configure(EntityTypeBuilder<InstructorDayOff> builder)
    {
        builder.HasIndex(d => new { d.InstructorId, d.Date }).IsUnique();
        builder.HasOne<Instructor>().WithMany().HasForeignKey(d => d.InstructorId).OnDelete(DeleteBehavior.Cascade);
    }
}

public class ClassOfferConfiguration : IEntityTypeConfiguration<ClassOffer>
{
    public void Configure(EntityTypeBuilder<ClassOffer> builder)
    {
        builder.HasIndex(o => new { o.BusinessId, o.InstructorId });
        builder.HasOne<Instructor>().WithMany().HasForeignKey(o => o.InstructorId).OnDelete(DeleteBehavior.Cascade);
        builder.ToTable(t =>
        {
            t.HasCheckConstraint("ck_class_offers_price", "price > 0");
            t.HasCheckConstraint("ck_class_offers_capacity", "capacity BETWEEN 1 AND 12");
        });
    }
}

public class ClassSessionConfiguration : IEntityTypeConfiguration<ClassSession>
{
    public void Configure(EntityTypeBuilder<ClassSession> builder)
    {
        builder.HasIndex(s => new { s.BusinessId, s.Date });
        builder.HasIndex(s => new { s.InstructorId, s.Date, s.StartHour }).IsUnique().HasFilter("status = 'Open'")
            .HasDatabaseName("ux_class_sessions_instructor_hour");
        builder.HasOne<Instructor>().WithMany().HasForeignKey(s => s.InstructorId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<ClassOffer>().WithMany().HasForeignKey(s => s.OfferId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Booking>().WithMany().HasForeignKey(s => s.BookingId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class ClassEnrollmentConfiguration : IEntityTypeConfiguration<ClassEnrollment>
{
    public void Configure(EntityTypeBuilder<ClassEnrollment> builder)
    {
        builder.HasIndex(e => e.SessionId);
        builder.HasIndex(e => e.PaymentId);
        builder.HasIndex(e => new { e.BusinessId, e.CustomerId });
        builder.HasOne<ClassSession>().WithMany().HasForeignKey(e => e.SessionId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Customer>().WithMany().HasForeignKey(e => e.CustomerId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class PublicProfileConfiguration : IEntityTypeConfiguration<PublicProfile>
{
    public void Configure(EntityTypeBuilder<PublicProfile> builder)
    {
        builder.Property(p => p.Slug).HasMaxLength(80);
        builder.Property(p => p.City).HasMaxLength(80);
        builder.Property(p => p.CitySlug).HasMaxLength(80);
        builder.Property(p => p.Address).HasMaxLength(200);
        builder.Property(p => p.Description).HasMaxLength(1000);
        builder.Property(p => p.Whatsapp).HasMaxLength(30);
        builder.Ignore(p => p.Listing);
        builder.HasIndex(p => p.BusinessId).IsUnique();
        builder.HasIndex(p => new { p.CitySlug, p.Slug }).IsUnique();
    }
}

public class StoredImageConfiguration : IEntityTypeConfiguration<StoredImage>
{
    public void Configure(EntityTypeBuilder<StoredImage> builder)
    {
        builder.Property(i => i.FileId).HasMaxLength(100);
        builder.Property(i => i.FilePath).HasMaxLength(300);
        builder.HasIndex(i => new { i.BusinessId, i.Owner, i.OwnerId, i.Position });
        builder.ToTable(t => t.HasCheckConstraint("ck_images_position", "position > 0"));
    }
}

public class PlatformAdminConfiguration : IEntityTypeConfiguration<PlatformAdmin>
{
    public void Configure(EntityTypeBuilder<PlatformAdmin> builder)
    {
        builder.Property(a => a.FullName).HasMaxLength(120);
        builder.Property(a => a.Username).HasMaxLength(60);
        builder.Property(a => a.PasswordHash).HasMaxLength(200);
        builder.HasIndex(a => a.Username).IsUnique();
    }
}

public class SubscriptionConfiguration : IEntityTypeConfiguration<Subscription>
{
    public void Configure(EntityTypeBuilder<Subscription> builder)
    {
        builder.HasIndex(s => s.BusinessId).IsUnique();
        builder.Property(s => s.Version).IsConcurrencyToken();
        builder.HasOne<Business>().WithMany().HasForeignKey(s => s.BusinessId).OnDelete(DeleteBehavior.Restrict);
        builder.ToTable(t =>
        {
            t.HasCheckConstraint("ck_subscriptions_price", "monthly_price > 0");
            t.HasCheckConstraint("ck_subscriptions_run_periods", "run_periods >= 0");
        });
    }
}

public class SubscriptionInvoiceConfiguration : IEntityTypeConfiguration<SubscriptionInvoice>
{
    public void Configure(EntityTypeBuilder<SubscriptionInvoice> builder)
    {
        builder.Property(i => i.Method).HasMaxLength(20);
        builder.Property(i => i.RegisteredBy).HasMaxLength(80);
        builder.Property(i => i.Note).HasMaxLength(200);
        builder.HasIndex(i => new { i.BusinessId, i.Sequence }).IsUnique();
        builder.HasIndex(i => i.BusinessId).IsUnique().HasFilter("status = 'Pending'").HasDatabaseName("ux_subscription_invoices_pending");
        builder.HasOne<Business>().WithMany().HasForeignKey(i => i.BusinessId).OnDelete(DeleteBehavior.Restrict);
        builder.ToTable(t => t.HasCheckConstraint("ck_subscription_invoices_amount", "amount > 0"));
    }
}

public class SubscriptionChargeConfiguration : IEntityTypeConfiguration<SubscriptionCharge>
{
    public void Configure(EntityTypeBuilder<SubscriptionCharge> builder)
    {
        builder.Property(c => c.Reference).HasMaxLength(60);
        builder.Property(c => c.BrebKey).HasMaxLength(100);
        builder.HasIndex(c => c.Reference).IsUnique();
        builder.HasIndex(c => c.InvoiceId);
        builder.HasOne<SubscriptionInvoice>().WithMany().HasForeignKey(c => c.InvoiceId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Business>().WithMany().HasForeignKey(c => c.BusinessId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class SubscriptionEventConfiguration : IEntityTypeConfiguration<SubscriptionEvent>
{
    public void Configure(EntityTypeBuilder<SubscriptionEvent> builder)
    {
        builder.Property(e => e.Type).HasMaxLength(40);
        builder.Property(e => e.Detail).HasMaxLength(500);
        builder.Property(e => e.Actor).HasMaxLength(80);
        builder.HasIndex(e => new { e.BusinessId, e.OccurredAt });
        builder.HasOne<Business>().WithMany().HasForeignKey(e => e.BusinessId).OnDelete(DeleteBehavior.Restrict);
    }
}
