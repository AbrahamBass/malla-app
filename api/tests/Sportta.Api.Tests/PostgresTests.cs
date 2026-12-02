using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Models;

namespace Sportta.Api.Tests;

public sealed class PostgresFactAttribute : FactAttribute
{
    public const string Variable = "SPORTTA_TEST_DB";

    public PostgresFactAttribute()
    {
        if (Environment.GetEnvironmentVariable(Variable) is null)
            Skip = $"Set {Variable} to a disposable PostgreSQL database.";
    }
}

public class PostgresTests
{
    [PostgresFact]
    public async Task Rejects_overlapping_bookings_on_the_same_court()
    {
        var tenant = new TenantContext(new HttpContextAccessor());
        var options = new DbContextOptionsBuilder<AppDbContext>();
        DatabaseSetup.Configure(options, Environment.GetEnvironmentVariable(PostgresFactAttribute.Variable));
        await using var db = new AppDbContext(options.Options, tenant);
        await db.Database.MigrateAsync();
        var business = new Business { Name = "Test" };
        db.Businesses.Add(business);
        await db.SaveChangesAsync();
        tenant.Use(business.Id);
        var court = new Court { Name = "A", Category = "Padel", PricePerHour = 1000 };
        var customer = new Customer { FullName = "Player", Phone = Guid.NewGuid().ToString("N")[..15] };
        db.AddRange(court, customer);
        db.Bookings.Add(Booking(court, customer, 10, 12));
        await db.SaveChangesAsync();
        db.Bookings.Add(Booking(court, customer, 11, 13));

        var error = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync());

        Assert.Equal(PostgresErrorCodes.ExclusionViolation, Assert.IsType<PostgresException>(error.InnerException).SqlState);
    }

    private static Booking Booking(Court court, Customer customer, int start, int end) => new()
    {
        CourtId = court.Id,
        CustomerId = customer.Id,
        Date = new DateOnly(2030, 1, 1),
        StartHour = start,
        EndHour = end
    };
}
