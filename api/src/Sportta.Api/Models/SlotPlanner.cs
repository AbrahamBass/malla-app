namespace Sportta.Api.Models;

public record FreeHour(int Hour, int Price);

public record DayContext(
    DateOnly Date,
    WeeklySchedule Schedule,
    IReadOnlyList<AvailabilityException> Exceptions,
    IReadOnlyList<Booking> Bookings,
    IReadOnlyList<Rate> Rates,
    int EarliestHour);

public static class SlotPlanner
{
    public const int HoursPerDay = 24;

    public static List<FreeHour> FreeHours(Court court, DayContext day)
    {
        if (!day.Schedule.IsActive)
            return [];

        var taken = new bool[HoursPerDay];
        foreach (var booking in day.Bookings.Where(b => b.CourtId == court.Id))
            for (var hour = booking.StartHour; hour < booking.EndHour; hour++)
                taken[hour] = true;

        var rates = day.Rates.OrderByDescending(r => r.Date.HasValue).ToList();
        return [.. Enumerable.Range(day.EarliestHour, Math.Max(0, HoursPerDay - day.EarliestHour))
            .Where(hour => !taken[hour] && IsOpen(day, hour))
            .Select(hour => new FreeHour(hour, PriceOf(court, rates, hour)))];
    }

    private static bool IsOpen(DayContext day, int hour)
    {
        var start = hour * 60;
        var end = start + 60;
        var isWithinSchedule = Minutes(day.Schedule.OpensAt) <= start && end <= Minutes(day.Schedule.ClosesAt);
        return isWithinSchedule && !day.Exceptions.Any(e => Covers(e.StartsAt, e.EndsAt, start, end));
    }

    private static int PriceOf(Court court, List<Rate> specificFirst, int hour)
    {
        var start = hour * 60;
        var rate = specificFirst.FirstOrDefault(r => Covers(r.StartsAt, r.EndsAt, start, start + 1));
        return rate?.PricePerHour ?? court.PricePerHour;
    }

    private static bool Covers(TimeOnly? from, TimeOnly? to, int start, int end) =>
        from is not { } opening || to is not { } closing || Minutes(opening) < end && start < Minutes(closing);

    private static int Minutes(TimeOnly time) => time.Hour * 60 + time.Minute;
}
