using System.Diagnostics;
using Sportta.Api.Models;

namespace Sportta.Api.Tests;

public class SlotPlannerTests
{
    private static readonly DateOnly Date = new(2030, 1, 7);
    private readonly Court _court = new() { Name = "A", Category = "Padel", PricePerHour = 50 };

    [Fact]
    public void Offers_only_whole_hours_inside_the_schedule()
    {
        var hours = SlotPlanner.FreeHours(_court, Day(opens: new(8, 30), closes: new(11, 45)));

        Assert.Equal([9, 10], hours.Select(h => h.Hour));
    }

    [Fact]
    public void Removes_booked_and_blocked_hours()
    {
        var booking = new Booking { CourtId = _court.Id, StartHour = 8, EndHour = 10 };
        var blocked = new AvailabilityException { StartsAt = new(11, 30), EndsAt = new(12, 0) };

        var hours = SlotPlanner.FreeHours(_court, Day(bookings: [booking], exceptions: [blocked], closes: new(13, 0)));

        Assert.Equal([10, 12], hours.Select(h => h.Hour));
    }

    [Fact]
    public void Offers_nothing_on_a_day_blocked_completely()
    {
        var hours = SlotPlanner.FreeHours(_court, Day(exceptions: [new AvailabilityException()]));

        Assert.Empty(hours);
    }

    [Fact]
    public void Prefers_the_date_rate_over_the_weekday_rate()
    {
        var weekly = new Rate { Weekday = Date.DayOfWeek, PricePerHour = 70 };
        var special = new Rate { Date = Date, StartsAt = new(9, 0), EndsAt = new(10, 0), PricePerHour = 90 };

        var hours = SlotPlanner.FreeHours(_court, Day(rates: [weekly, special], closes: new(11, 0)));

        Assert.Equal([70, 90, 70], hours.Select(h => h.Price));
    }

    [Fact]
    public void Plans_a_full_day_for_fifty_courts_in_under_fifty_milliseconds()
    {
        var courts = Enumerable.Range(0, 50)
            .Select(i => new Court { Name = $"{i}", Category = "Padel", PricePerHour = 50 })
            .ToList();
        var bookings = courts.SelectMany(c => Enumerable.Range(8, 7)
            .Select(i => new Booking { CourtId = c.Id, StartHour = i * 2 - 8, EndHour = i * 2 - 7 })).ToList();
        var day = Day(bookings: bookings, rates: [new Rate { Weekday = Date.DayOfWeek, PricePerHour = 70 }]);
        SlotPlanner.FreeHours(courts[0], day);
        var watch = Stopwatch.StartNew();

        var planned = courts.Sum(court => SlotPlanner.FreeHours(court, day).Count);

        Assert.True(planned > 0);
        Assert.True(watch.ElapsedMilliseconds < 50, $"Took {watch.ElapsedMilliseconds} ms");
    }

    private static DayContext Day(
        TimeOnly? opens = null,
        TimeOnly? closes = null,
        List<Booking>? bookings = null,
        List<AvailabilityException>? exceptions = null,
        List<Rate>? rates = null) =>
        new(
            Date,
            new WeeklySchedule { IsActive = true, OpensAt = opens ?? new(8, 0), ClosesAt = closes ?? new(22, 0) },
            exceptions ?? [],
            bookings ?? [],
            rates ?? [],
            0);
}
