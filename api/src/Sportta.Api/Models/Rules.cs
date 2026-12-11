using System.Globalization;
using System.Text;

namespace Sportta.Api.Models;

public readonly record struct DaySpan(TimeOnly? From, TimeOnly? To)
{
    private const int MinutesPerDay = 24 * 60;

    public bool IsValid => From is null && To is null || From is { } from && To is { } to && from < to;

    private int Start => From is { } from ? Minutes(from) : 0;

    private int End => To is { } to ? Minutes(to) : MinutesPerDay;

    public bool Overlaps(DaySpan other) => Start < other.End && other.Start < End;

    private static int Minutes(TimeOnly time) => time.Hour * 60 + time.Minute;
}

public static class TextNormalizer
{
    public static string Normalize(string text) =>
        string.Concat(text.Trim().Normalize(NormalizationForm.FormD)
                .Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark))
            .ToLowerInvariant();
}

public static class Weeks
{
    private static readonly TimeOnly DefaultOpening = new(8, 0);
    private static readonly TimeOnly DefaultClosing = new(22, 0);

    public static IEnumerable<DayOfWeek> MondayFirst() =>
        Enum.GetValues<DayOfWeek>().OrderBy(Position);

    public static int Position(DayOfWeek day) => ((int)day + 6) % 7;

    public static WeeklySchedule Default(DayOfWeek day) => new()
    {
        Weekday = day,
        IsActive = day != DayOfWeek.Sunday,
        OpensAt = DefaultOpening,
        ClosesAt = DefaultClosing
    };
}
