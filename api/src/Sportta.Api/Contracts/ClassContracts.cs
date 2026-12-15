using System.ComponentModel.DataAnnotations;
using Sportta.Api.Models;

namespace Sportta.Api.Contracts;

public record InstructorRequest(
    [Required, StringLength(80)] string Name,
    [StringLength(ClassRules.MaxBioLength)] string Bio,
    [Required, StringLength(60)] string Category,
    bool IsActive);

public record AvailabilityWindowRequest(DayOfWeek Weekday, [Range(0, 23)] int StartHour, [Range(1, 24)] int EndHour);

public record InstructorScheduleRequest(
    [Required] IReadOnlyList<AvailabilityWindowRequest> Windows,
    [Required] IReadOnlyList<DateOnly> DaysOff);

public record OfferRequest(Guid? Id, ClassKind Kind, [Range(1, 100_000_000)] int Price, [Range(1, ClassRules.MaxGroupCapacity)] int Capacity, bool IsActive);

public record InstructorOffersRequest([Required] IReadOnlyList<OfferRequest> Offers);

public record OfferResponse(Guid Id, ClassKind Kind, int Price, int Capacity, bool IsActive);

public record InstructorResponse(
    Guid Id,
    string Name,
    string Bio,
    string Category,
    bool IsActive,
    ImageResponse? Photo,
    IReadOnlyList<AvailabilityWindowRequest> Windows,
    IReadOnlyList<DateOnly> DaysOff,
    IReadOnlyList<OfferResponse> Offers,
    IReadOnlyList<string> Missing);

public record ClassEnrollRequest(
    Guid InstructorId,
    Guid OfferId,
    DateOnly Date,
    [Range(0, 23)] int StartHour,
    [Required, StringLength(30)] string CustomerPhone,
    [StringLength(120)] string? CustomerName);

public record ClassPaymentResponse(int Amount, PaymentStatus Status, string? Qr, string? BrebKey, DateTimeOffset? ExpiresAt);

public record ClassEnrollmentResponse(
    Guid Id,
    Guid SessionId,
    Guid InstructorId,
    string InstructorName,
    Guid CourtId,
    string CourtName,
    DateOnly Date,
    int StartHour,
    int EndHour,
    ClassKind Kind,
    int Capacity,
    int SeatsLeft,
    int SeatPrice,
    EnrollmentStatus Status,
    ClassPaymentResponse? Payment);

public record ClassSeatResponse(Guid Id, string CustomerName, string CustomerPhone, EnrollmentStatus Status, int SeatPrice, int Paid);

public record ClassSessionResponse(
    Guid Id,
    Guid InstructorId,
    string InstructorName,
    Guid CourtId,
    string CourtName,
    Guid BookingId,
    DateOnly Date,
    int StartHour,
    int EndHour,
    ClassKind Kind,
    int Capacity,
    ClassSessionStatus Status,
    IReadOnlyList<ClassSeatResponse> Seats);

public record ClassSlotOffer(Guid OfferId, ClassKind Kind, int Price, int SeatsLeft);

public record ClassSlot(int Hour, IReadOnlyList<ClassSlotOffer> Offers);

public record ClassDayResponse(Guid InstructorId, DateOnly Date, IReadOnlyList<ClassSlot> Slots);

public record AgentOfferResponse(Guid Id, ClassKind Kind, int Price, int Capacity);

public record AgentInstructorResponse(
    Guid Id, string Name, string Bio, string Category, string PhotoUrl, IReadOnlyList<AgentOfferResponse> Offers);

public record AgentClassBookingResponse(
    Guid Id,
    string InstructorName,
    string CourtName,
    DateOnly Date,
    int StartHour,
    int EndHour,
    ClassKind Kind,
    int SeatPrice,
    int SeatsLeft,
    EnrollmentStatus Status,
    ClassPaymentResponse? Payment);

public record AgentPhoneRequest([Required, StringLength(30)] string Phone);
