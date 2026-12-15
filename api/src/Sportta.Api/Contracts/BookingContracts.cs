using System.ComponentModel.DataAnnotations;
using Sportta.Api.Models;

namespace Sportta.Api.Contracts;

public record ManualPaymentDto(PaymentMethod Method, [Range(1, int.MaxValue)] int Amount);

public record BookingRequest(
    Guid CourtId,
    DateOnly Date,
    [Range(0, 23)] int StartHour,
    [Range(1, 24)] int EndHour,
    [Required, StringLength(120)] string CustomerName,
    [Required, StringLength(20)] string CustomerPhone,
    ManualPaymentDto? Payment);

public record BookingResponse(
    Guid Id,
    Guid CourtId,
    DateOnly Date,
    int StartHour,
    int EndHour,
    BookingStatus Status,
    int TotalPrice,
    string CustomerName,
    bool IsClass = false);

public record CourtHoursResponse(Guid CourtId, string CourtName, IReadOnlyList<FreeHour> Hours);

public record BookingStatusRequest(BookingStatus Status);

public record AddPaymentRequest(PaymentMethod Method, [Range(1, int.MaxValue)] int Amount);

public record BookingPaymentResponse(
    Guid Id,
    PaymentMethod Method,
    int Amount,
    PaymentStatus Status,
    DateTimeOffset CreatedAt,
    DateTimeOffset? PaidAt,
    string? Qr,
    string? BrebKey);

public record BookingDetailResponse(
    Guid Id,
    Guid CourtId,
    DateOnly Date,
    int StartHour,
    int EndHour,
    BookingStatus Status,
    int TotalPrice,
    int PaidAmount,
    int PendingAmount,
    string CustomerName,
    string CustomerPhone,
    IReadOnlyList<BookingPaymentResponse> Payments);
