using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class BusinessCalendar(TimeProvider clock)
{
    public DateTime Now(Business business) =>
        TimeZoneInfo.ConvertTime(clock.GetUtcNow(), TimeZoneInfo.FindSystemTimeZoneById(business.TimeZone)).DateTime;

    public DateOnly Today(Business business) => DateOnly.FromDateTime(Now(business));
}

public class AvailabilityService(IAvailabilityRepository availability, BusinessCalendar calendar)
{
    public async Task<AvailabilityResponse> GetAsync(CancellationToken token)
    {
        var business = await availability.BusinessAsync(token);
        var saved = (await availability.WeekAsync(token)).ToDictionary(day => day.Weekday);
        var week = Weeks.MondayFirst()
            .Select(day => saved.GetValueOrDefault(day) ?? Weeks.Default(day))
            .Select(day => new DayScheduleDto(day.Weekday, day.IsActive, day.OpensAt, day.ClosesAt));
        var exceptions = (await availability.ExceptionsFromAsync(calendar.Today(business), token))
            .Select(e => new ExceptionDto(e.Date, e.StartsAt, e.EndsAt));
        return new AvailabilityResponse(business.MaxDaysAhead, [.. week], [.. exceptions]);
    }

    public async Task<AvailabilityResponse> SaveScheduleAsync(ScheduleRequest request, CancellationToken token)
    {
        EnsureValid(request.Week);
        var business = await availability.BusinessAsync(token);
        business.MaxDaysAhead = request.MaxDaysAhead;
        var saved = (await availability.WeekAsync(token)).ToDictionary(day => day.Weekday);
        foreach (var day in request.Week)
            Apply(saved.GetValueOrDefault(day.Weekday) ?? Create(day.Weekday), day);
        await availability.SaveAsync(token);
        return await GetAsync(token);
    }

    public async Task<AvailabilityResponse> BlockAsync(ExceptionsRequest request, CancellationToken token)
    {
        var span = new DaySpan(request.From, request.To);
        if (!span.IsValid)
            throw new DomainException("INVALID_RANGE", "La hora final debe ser mayor a la inicial.");
        var today = calendar.Today(await availability.BusinessAsync(token));
        if (request.Dates.Any(date => date < today))
            throw new DomainException("PAST_DATE", "No se pueden bloquear fechas pasadas.");
        var existing = await availability.ExceptionsFromAsync(today, token);
        foreach (var date in request.Dates.Distinct())
            Block(date, span, [.. existing.Where(e => e.Date == date)]);
        await availability.SaveAsync(token);
        return await GetAsync(token);
    }

    public async Task<AvailabilityResponse> UnblockAsync(DateOnly date, DaySpan span, CancellationToken token)
    {
        var matches = (await availability.ExceptionsFromAsync(date, token))
            .Where(e => e.Date == date && e.StartsAt == span.From && e.EndsAt == span.To);
        availability.Remove(matches);
        await availability.SaveAsync(token);
        return await GetAsync(token);
    }

    private void Block(DateOnly date, DaySpan span, List<AvailabilityException> sameDate)
    {
        var isBlockedAllDay = sameDate.Any(e => e.StartsAt is null);
        var isRepeated = sameDate.Any(e => e.StartsAt == span.From && e.EndsAt == span.To);
        if (isBlockedAllDay || isRepeated)
            return;
        if (span.From is null)
            availability.Remove(sameDate);
        availability.Add(new AvailabilityException { Date = date, StartsAt = span.From, EndsAt = span.To });
    }

    private WeeklySchedule Create(DayOfWeek weekday)
    {
        var day = Weeks.Default(weekday);
        availability.Add(day);
        return day;
    }

    private static void Apply(WeeklySchedule day, DayScheduleDto changes)
    {
        day.IsActive = changes.IsActive;
        day.OpensAt = changes.OpensAt;
        day.ClosesAt = changes.ClosesAt;
    }

    private static void EnsureValid(IReadOnlyList<DayScheduleDto> week)
    {
        if (week.Select(day => day.Weekday).Distinct().Count() != week.Count)
            throw new DomainException("INVALID_WEEK", "Cada día debe aparecer una sola vez.");
        if (week.Any(day => day.IsActive && day.ClosesAt <= day.OpensAt))
            throw new DomainException("INVALID_RANGE", "La hora de cierre debe ser mayor a la de apertura.");
    }
}

public class RateService(IRateRepository rates, IAvailabilityRepository availability, BusinessCalendar calendar)
{
    public async Task<List<RateDto>> ListAsync(CancellationToken token) =>
        [.. (await rates.ListAsync(token))
            .OrderBy(r => r.Date).ThenBy(r => r.Weekday is { } day ? Weeks.Position(day) : 0).ThenBy(r => r.StartsAt)
            .Select(r => new RateDto(r.Weekday, r.Date, r.StartsAt, r.EndsAt, r.PricePerHour))];

    public async Task<List<RateDto>> CreateAsync(RatesRequest request, CancellationToken token)
    {
        var span = new DaySpan(request.From, request.To);
        if (!span.IsValid)
            throw new DomainException("INVALID_RANGE", "La hora final debe ser mayor a la inicial.");
        var created = await TargetsAsync(request, token);
        var existing = await rates.ListAsync(token);
        if (created.Any(rate => existing.Any(other => Collide(rate, other))))
            throw DomainException.Conflict("RATE_OVERLAP", "Ya existe una tarifa en ese horario.");
        created.ForEach(rates.Add);
        await rates.SaveAsync(token);
        return await ListAsync(token);
    }

    public async Task<List<RateDto>> RemoveAsync(RateKey key, CancellationToken token)
    {
        var rate = (await rates.ListAsync(token)).FirstOrDefault(r =>
            r.Weekday == key.Weekday && r.Date == key.Date && r.StartsAt == key.From && r.EndsAt == key.To)
            ?? throw DomainException.NotFound("RATE_NOT_FOUND", "La tarifa no existe.");
        rates.Remove(rate);
        await rates.SaveAsync(token);
        return await ListAsync(token);
    }

    private async Task<List<Rate>> TargetsAsync(RatesRequest request, CancellationToken token)
    {
        var weekdays = request.Weekdays?.Distinct().ToList() ?? [];
        if (request.Date is null == (weekdays.Count == 0))
            throw new DomainException("INVALID_TARGET", "Indica días de la semana o una fecha.");
        if (request.Date is not { } date)
            return [.. weekdays.Select(day => Build(request, day, null))];
        if (date < calendar.Today(await availability.BusinessAsync(token)))
            throw new DomainException("PAST_DATE", "La fecha no puede estar en el pasado.");
        return [Build(request, null, date)];
    }

    private static Rate Build(RatesRequest request, DayOfWeek? weekday, DateOnly? date) => new()
    {
        Weekday = weekday,
        Date = date,
        StartsAt = request.From,
        EndsAt = request.To,
        PricePerHour = request.PricePerHour
    };

    private static bool Collide(Rate a, Rate b) =>
        a.Weekday == b.Weekday && a.Date == b.Date
        && new DaySpan(a.StartsAt, a.EndsAt).Overlaps(new DaySpan(b.StartsAt, b.EndsAt));
}
