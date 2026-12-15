using Sportta.Api.Models;

namespace Sportta.Api.Tests;

public class ClassRulesTests
{
    [Theory]
    [InlineData(ClassKind.Individual, 5, 1)]
    [InlineData(ClassKind.Group, 4, 4)]
    public void Fixes_the_capacity_of_individual_classes(ClassKind kind, int requested, int expected)
    {
        Assert.Equal(expected, ClassRules.CapacityFor(kind, requested));
    }

    [Theory]
    [InlineData(ClassKind.Individual, 1, true)]
    [InlineData(ClassKind.Individual, 2, false)]
    [InlineData(ClassKind.Group, 1, false)]
    [InlineData(ClassKind.Group, 2, true)]
    [InlineData(ClassKind.Group, 12, true)]
    [InlineData(ClassKind.Group, 13, false)]
    public void Validates_the_capacity_for_each_kind(ClassKind kind, int capacity, bool expected)
    {
        Assert.Equal(expected, ClassRules.IsValidCapacity(kind, capacity));
    }

    [Theory]
    [InlineData(60_000, 0, 10_000, 1_000_000, 0)]
    [InlineData(60_000, 50, 10_000, 1_000_000, 30_000)]
    [InlineData(60_001, 50, 10_000, 1_000_000, 30_001)]
    [InlineData(15_000, 20, 10_000, 1_000_000, 10_000)]
    [InlineData(8_000, 50, 10_000, 1_000_000, 0)]
    [InlineData(5_000_000, 50, 10_000, 1_000_000, 1_000_000)]
    public void Computes_the_advance_within_the_charge_limits(int price, int percentage, int minimum, int maximum, int expected)
    {
        Assert.Equal(expected, ClassRules.Advance(price, percentage, minimum, maximum));
    }

    [Fact]
    public void Counts_a_held_seat_only_until_its_hold_expires()
    {
        var now = DateTimeOffset.UtcNow;
        var held = new ClassEnrollment { Status = EnrollmentStatus.Held, HoldExpiresAt = now.AddMinutes(5) };

        Assert.True(held.IsActiveAt(now));
        Assert.False(held.IsActiveAt(now.AddMinutes(6)));
        Assert.True(new ClassEnrollment { Status = EnrollmentStatus.Confirmed }.IsActiveAt(now.AddDays(1)));
        Assert.False(new ClassEnrollment { Status = EnrollmentStatus.Cancelled }.IsActiveAt(now));
    }
}
