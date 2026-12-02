using System.ComponentModel.DataAnnotations;
using Sportta.Api.Models;

namespace Sportta.Api.Contracts;

public record PaymentPolicyRequest([Required, StringLength(80)] string Name, [Range(1, 100)] int Percentage);

public record PaymentPolicyResponse(Guid Id, string Name, int Percentage);

public record EmployeeRequest(
    [Required, StringLength(120)] string FullName,
    [Required, RegularExpression("^[A-Za-z0-9._-]{3,60}$")] string Username,
    [Required, StringLength(100, MinimumLength = 8)] string Password,
    [Required, EnumDataType(typeof(EmployeeRole))] string Role);

public record EmployeeResponse(Guid Id, string FullName, string Username, string Role);

public record ProfileRequest(
    [Required, StringLength(120)] string FullName,
    [Required, RegularExpression("^[A-Za-z0-9._-]{3,60}$")] string Username);

public record DayScheduleDto(DayOfWeek Weekday, bool IsActive, TimeOnly OpensAt, TimeOnly ClosesAt);

public record ScheduleRequest(
    [Range(0, 365)] int MaxDaysAhead,
    [Required, Length(7, 7)] IReadOnlyList<DayScheduleDto> Week);

public record ExceptionDto(DateOnly Date, TimeOnly? From, TimeOnly? To);

public record ExceptionsRequest(
    [Required, Length(1, 90)] IReadOnlyList<DateOnly> Dates,
    TimeOnly? From,
    TimeOnly? To);

public record AvailabilityResponse(
    int MaxDaysAhead,
    IReadOnlyList<DayScheduleDto> Week,
    IReadOnlyList<ExceptionDto> Exceptions);

public record RateDto(DayOfWeek? Weekday, DateOnly? Date, TimeOnly? From, TimeOnly? To, int PricePerHour);

public record RatesRequest(
    IReadOnlyList<DayOfWeek>? Weekdays,
    DateOnly? Date,
    TimeOnly? From,
    TimeOnly? To,
    [Range(1, 100_000_000)] int PricePerHour);

public record RateKey(DayOfWeek? Weekday, DateOnly? Date, TimeOnly? From, TimeOnly? To);
