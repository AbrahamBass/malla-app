using Microsoft.EntityFrameworkCore;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;

namespace Sportta.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options, ITenantContext tenant) : DbContext(options)
{
    public Guid CurrentBusinessId => tenant.BusinessId ?? Guid.Empty;

    public DbSet<Business> Businesses => Set<Business>();
    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<PaymentPolicy> PaymentPolicies => Set<PaymentPolicy>();
    public DbSet<Court> Courts => Set<Court>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Booking> Bookings => Set<Booking>();
    public DbSet<BookingPayment> BookingPayments => Set<BookingPayment>();
    public DbSet<WeeklySchedule> WeeklySchedules => Set<WeeklySchedule>();
    public DbSet<AvailabilityException> AvailabilityExceptions => Set<AvailabilityException>();
    public DbSet<Rate> Rates => Set<Rate>();
    public DbSet<CashMovement> CashMovements => Set<CashMovement>();
    public DbSet<AuditEvent> AuditEvents => Set<AuditEvent>();
    public DbSet<PaymentGatewayConfig> PaymentGatewayConfigs => Set<PaymentGatewayConfig>();
    public DbSet<IdempotencyRecord> IdempotencyRecords => Set<IdempotencyRecord>();
    public DbSet<BackgroundJob> BackgroundJobs => Set<BackgroundJob>();
    public DbSet<Instructor> Instructors => Set<Instructor>();
    public DbSet<InstructorAvailability> InstructorAvailabilities => Set<InstructorAvailability>();
    public DbSet<InstructorDayOff> InstructorDaysOff => Set<InstructorDayOff>();
    public DbSet<ClassOffer> ClassOffers => Set<ClassOffer>();
    public DbSet<ClassSession> ClassSessions => Set<ClassSession>();
    public DbSet<ClassEnrollment> ClassEnrollments => Set<ClassEnrollment>();
    public DbSet<PublicProfile> PublicProfiles => Set<PublicProfile>();
    public DbSet<StoredImage> StoredImages => Set<StoredImage>();
    public DbSet<PlatformAdmin> PlatformAdmins => Set<PlatformAdmin>();
    public DbSet<Subscription> Subscriptions => Set<Subscription>();
    public DbSet<SubscriptionEvent> SubscriptionEvents => Set<SubscriptionEvent>();
    public DbSet<SubscriptionInvoice> SubscriptionInvoices => Set<SubscriptionInvoice>();
    public DbSet<SubscriptionCharge> SubscriptionCharges => Set<SubscriptionCharge>();

    protected override void ConfigureConventions(ModelConfigurationBuilder builder)
    {
        builder.Properties<EmployeeRole>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<BookingStatus>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<BookingSource>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<PaymentMethod>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<PaymentStatus>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<MovementType>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<MovementCategory>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<MovementSource>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<JobStatus>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<SubscriptionStatus>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<ClassKind>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<ClassSessionStatus>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<EnrollmentStatus>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<ImageOwner>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<InvoiceStatus>().HaveConversion<string>().HaveMaxLength(20);
        builder.Properties<ChargeStatus>().HaveConversion<string>().HaveMaxLength(20);
    }

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
        ScopeToTenant<Employee>(model);
        ScopeToTenant<PaymentPolicy>(model);
        ScopeToTenant<Court>(model);
        ScopeToTenant<Customer>(model);
        ScopeToTenant<Booking>(model);
        ScopeToTenant<BookingPayment>(model);
        ScopeToTenant<WeeklySchedule>(model);
        ScopeToTenant<AvailabilityException>(model);
        ScopeToTenant<Rate>(model);
        ScopeToTenant<CashMovement>(model);
        ScopeToTenant<PaymentGatewayConfig>(model);
        ScopeToTenant<AuditEvent>(model);
        ScopeToTenant<StoredImage>(model);
        ScopeToTenant<PublicProfile>(model);
        ScopeToTenant<Instructor>(model);
        ScopeToTenant<InstructorAvailability>(model);
        ScopeToTenant<InstructorDayOff>(model);
        ScopeToTenant<ClassOffer>(model);
        ScopeToTenant<ClassSession>(model);
        ScopeToTenant<ClassEnrollment>(model);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        GuardTenantWrites();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        GuardTenantWrites();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    private void ScopeToTenant<T>(ModelBuilder model) where T : class, ITenantOwned
    {
        model.Entity<T>().HasQueryFilter(entity => entity.BusinessId == CurrentBusinessId);
        model.Entity<T>().HasOne<Business>().WithMany().HasForeignKey(entity => entity.BusinessId)
            .OnDelete(DeleteBehavior.Restrict);
    }

    private void GuardTenantWrites()
    {
        var writes = ChangeTracker.Entries<ITenantOwned>()
            .Where(entry => entry.State is EntityState.Added or EntityState.Modified or EntityState.Deleted);
        foreach (var entry in writes)
        {
            if (tenant.BusinessId is not { } current)
                throw new InvalidOperationException("A tenant is required to write tenant data.");
            if (entry.State == EntityState.Added && entry.Entity.BusinessId == Guid.Empty)
                entry.Entity.BusinessId = current;
            if (entry.Entity.BusinessId != current)
                throw new InvalidOperationException("Cross-tenant write rejected.");
        }
    }
}
