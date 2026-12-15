using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Models;

namespace Sportta.Api.Tests;

public class ClassBookingApiTests : IClassFixture<ApiFactory>
{
    private const string SecondPhone = "573002223344";
    private const string ThirdPhone = "573003334455";
    private readonly ApiFactory _api;

    public ClassBookingApiTests(ApiFactory api)
    {
        _api = api;
        _api.Clock.Reset();
        _api.Factus.IsDown = false;
    }

    [Fact]
    public async Task Offers_the_instructor_hours_with_their_offers_and_prices()
    {
        var club = await ClassClub.CreateAsync(_api);

        var day = await club.AgentDayAsync();

        Assert.Equal([9, 10, 11, 12], day.Slots.Select(s => s.Hour));
        var slot = day.Slots.Single(s => s.Hour == ClassClub.Hour);
        Assert.Equal(ClassClub.IndividualPrice, slot.Offers.Single(o => o.Kind == ClassKind.Individual).Price);
        Assert.Equal(ClassClub.GroupCapacity, slot.Offers.Single(o => o.Kind == ClassKind.Group).SeatsLeft);
    }

    [Fact]
    public async Task Offers_nothing_on_a_day_off_outside_the_window_or_the_past()
    {
        var club = await ClassClub.CreateAsync(_api);
        var off = club.Date.AddDays(1);
        await club.SetScheduleAsync(club.InstructorId, ClassClub.EveryDay(), off);

        Assert.Empty((await club.AgentDayAsync(off)).Slots);
        Assert.Empty((await club.AgentDayAsync(DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-3))).Slots);
        Assert.Empty((await club.AgentDayAsync(DateOnly.FromDateTime(DateTime.UtcNow).AddDays(60))).Slots);
    }

    [Fact]
    public async Task Hides_an_hour_when_every_court_of_the_sport_is_taken()
    {
        var club = await ClassClub.CreateAsync(_api);
        await ClassClub.Post(club.Staff, "/api/bookings", new BookingRequest(club.CourtId, club.Date, ClassClub.Hour, ClassClub.Hour + 1, "Cliente", "573009998877", null));

        var day = await club.AgentDayAsync();

        Assert.DoesNotContain(day.Slots, s => s.Hour == ClassClub.Hour);
        Assert.Contains(day.Slots, s => s.Hour == ClassClub.Hour + 1);
    }

    [Fact]
    public async Task Ignores_courts_of_another_sport()
    {
        var club = await ClassClub.CreateAsync(_api);
        var id = await club.CreateInstructorAsync("Pablo Tenis", "Tenis");
        await club.CreateCourtAsync("Tenis 1", "Tenis");
        await club.SetOffersAsync(id, new OfferRequest(null, ClassKind.Individual, 50_000, 1, true));
        await club.SetScheduleAsync(id, ClassClub.EveryDay());
        await ClassClub.Post(club.Staff, "/api/bookings", new BookingRequest(club.CourtId, club.Date, ClassClub.Hour, ClassClub.Hour + 1, "Cliente", "573009998877", null));
        await club.ActivateAsync(id, "Pablo Tenis", "Tenis");

        var day = await club.AgentDayAsync(instructor: id);

        Assert.Contains(day.Slots, s => s.Hour == ClassClub.Hour);
    }

    [Fact]
    public async Task Books_an_individual_class_without_advance_when_the_court_has_no_policy()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);

        var response = await club.AgentBookAsync(club.Request(club.IndividualOfferId));
        var booking = await ClassClub.Read<AgentClassBookingResponse>(response);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(EnrollmentStatus.Confirmed, booking.Status);
        Assert.Null(booking.Payment);
        Assert.Equal("Laura Gómez", booking.InstructorName);
        Assert.Equal("Cancha 1", booking.CourtName);
        Assert.Equal(ClassClub.Hour + 1, booking.EndHour);
        Assert.Equal(0, booking.SeatsLeft);
    }

    [Fact]
    public async Task Holds_the_court_with_a_class_booking_that_shows_in_the_calendar()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        await club.AgentBookAsync(club.Request(club.IndividualOfferId));

        var bookings = await ClassClub.Read<List<BookingResponse>>(await club.Staff.GetAsync($"/api/bookings?from={club.Date:yyyy-MM-dd}&to={club.Date:yyyy-MM-dd}"));

        var holder = Assert.Single(bookings);
        Assert.True(holder.IsClass);
        Assert.Equal(BookingStatus.Confirmed, holder.Status);
        Assert.Equal(ClassClub.IndividualPrice, holder.TotalPrice);
        Assert.Equal(club.CourtId, holder.CourtId);
        Assert.Equal(ClassClub.Hour, holder.StartHour);
    }

    [Fact]
    public async Task Stops_normal_bookings_on_the_hour_a_class_holds()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        await club.AgentBookAsync(club.Request(club.IndividualOfferId));

        var response = await ClassClub.Post(club.Staff, "/api/bookings", new BookingRequest(club.CourtId, club.Date, ClassClub.Hour, ClassClub.Hour + 1, "Otro", "573009998877", null));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Refuses_a_second_student_in_an_individual_class()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        await club.AgentBookAsync(club.Request(club.IndividualOfferId));

        var response = await club.AgentBookAsync(club.Request(club.IndividualOfferId, SecondPhone, "Luis"));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("CLASS_FULL", await ClassClub.CodeOf(response));
    }

    [Fact]
    public async Task Fills_a_group_class_seat_by_seat_and_shows_the_seats_left()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        var phones = new[] { ClassClub.Phone, SecondPhone, ThirdPhone, "573004445566" };

        for (var index = 0; index < phones.Length; index++)
        {
            var booking = await ClassClub.Read<AgentClassBookingResponse>(await club.AgentBookAsync(club.Request(club.GroupOfferId, phones[index], $"Alumno {index}")));
            Assert.Equal(ClassClub.GroupCapacity - index - 1, booking.SeatsLeft);
        }

        var fifth = await club.AgentBookAsync(club.Request(club.GroupOfferId, "573005556677", "Alumno 5"));
        Assert.Equal("CLASS_FULL", await ClassClub.CodeOf(fifth));
        Assert.DoesNotContain(( await club.AgentDayAsync()).Slots, s => s.Hour == ClassClub.Hour);
    }

    [Fact]
    public async Task Shows_a_half_full_group_class_as_joinable_with_the_seats_left()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        await club.AgentBookAsync(club.Request(club.GroupOfferId));

        var slot = (await club.AgentDayAsync()).Slots.Single(s => s.Hour == ClassClub.Hour);

        var offer = Assert.Single(slot.Offers);
        Assert.Equal(club.GroupOfferId, offer.OfferId);
        Assert.Equal(ClassClub.GroupCapacity - 1, offer.SeatsLeft);
    }

    [Fact]
    public async Task Uses_a_single_court_hold_for_the_whole_group()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        await club.AgentBookAsync(club.Request(club.GroupOfferId));
        await club.AgentBookAsync(club.Request(club.GroupOfferId, SecondPhone, "Luis"));

        var bookings = await ClassClub.Read<List<BookingResponse>>(await club.Staff.GetAsync($"/api/bookings?from={club.Date:yyyy-MM-dd}&to={club.Date:yyyy-MM-dd}"));

        Assert.Equal(ClassClub.GroupPrice * ClassClub.GroupCapacity, Assert.Single(bookings).TotalPrice);
    }

    [Fact]
    public async Task Refuses_the_same_student_twice_and_a_different_offer_on_an_open_class()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        await club.AgentBookAsync(club.Request(club.GroupOfferId));

        var again = await club.AgentBookAsync(club.Request(club.GroupOfferId));
        var other = await club.AgentBookAsync(club.Request(club.IndividualOfferId, SecondPhone, "Luis"));

        Assert.Equal("ALREADY_ENROLLED", await ClassClub.CodeOf(again));
        Assert.Equal("CLASS_OFFER_MISMATCH", await ClassClub.CodeOf(other));
    }

    [Fact]
    public async Task Refuses_hours_outside_the_instructor_window_and_dates_outside_the_horizon()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);

        var late = await club.AgentBookAsync(club.Request(club.IndividualOfferId, hour: 16));
        var far = await club.AgentBookAsync(club.Request(club.IndividualOfferId, date: club.Date.AddDays(60)));
        var past = await club.AgentBookAsync(club.Request(club.IndividualOfferId, date: DateOnly.FromDateTime(DateTime.UtcNow).AddDays(-2)));

        Assert.Equal(HttpStatusCode.Conflict, late.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, far.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, past.StatusCode);
    }

    [Fact]
    public async Task Answers_not_found_for_unknown_inactive_or_foreign_instructors_and_offers()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        var other = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        await club.Staff.DeleteAsync($"/api/instructors/{club.InstructorId}");

        Assert.Equal(HttpStatusCode.NotFound, (await club.AgentBookAsync(club.Request(club.IndividualOfferId))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.AgentBookAsync(other.Request(club.IndividualOfferId))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.AgentBookAsync(other.Request(other.IndividualOfferId, instructor: Guid.NewGuid()))).StatusCode);
    }

    [Fact]
    public async Task Needs_a_name_for_a_new_customer_and_reuses_an_existing_one()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);

        var nameless = await club.AgentBookAsync(club.Request(club.GroupOfferId, name: null));
        await club.AgentBookAsync(club.Request(club.GroupOfferId));
        var returning = await club.AgentBookAsync(club.Request(club.GroupOfferId, SecondPhone, "Luis"));
        var sessions = await ClassClub.Read<List<ClassSessionResponse>>(await club.Staff.GetAsync($"/api/classes?from={club.Date:yyyy-MM-dd}&to={club.Date:yyyy-MM-dd}"));

        Assert.Equal(HttpStatusCode.NotFound, nameless.StatusCode);
        Assert.Equal(HttpStatusCode.Created, returning.StatusCode);
        Assert.Equal(["Ana Pérez", "Luis"], sessions.Single().Seats.Select(s => s.CustomerName));
    }

    [Fact]
    public async Task Lets_staff_enroll_a_student_without_advance_even_when_the_court_asks_for_one()
    {
        var club = await ClassClub.CreateAsync(_api);

        var response = await club.StaffEnrollAsync(club.Request(club.IndividualOfferId));
        var enrollment = await ClassClub.Read<ClassEnrollmentResponse>(response);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(EnrollmentStatus.Confirmed, enrollment.Status);
        Assert.Null(enrollment.Payment);
    }

    [Fact]
    public async Task Charges_the_advance_of_the_court_policy_with_a_qr_and_holds_the_seat()
    {
        var club = await ClassClub.CreateAsync(_api);

        var booking = await ClassClub.Read<AgentClassBookingResponse>(await club.AgentBookAsync(club.Request(club.IndividualOfferId)));

        Assert.Equal(EnrollmentStatus.Held, booking.Status);
        Assert.Equal(ClassClub.IndividualPrice / 2, booking.Payment!.Amount);
        Assert.False(string.IsNullOrEmpty(booking.Payment.Qr));
        Assert.InRange(booking.Payment.ExpiresAt!.Value - DateTimeOffset.UtcNow, TimeSpan.FromMinutes(19), TimeSpan.FromMinutes(21));
    }

    [Fact]
    public async Task Confirms_the_seat_records_the_cash_and_notifies_the_paying_student_when_the_qr_is_paid()
    {
        var club = await ClassClub.CreateAsync(_api);
        await club.Staff.PutAsJsonAsync("/api/agent-webhook", new { url = "https://n8n.test/hook" });
        await club.AgentBookAsync(club.Request(club.GroupOfferId));
        var second = await ClassClub.Read<AgentClassBookingResponse>(await club.AgentBookAsync(club.Request(club.GroupOfferId, SecondPhone, "Luis")));
        var reference = (await References(club.BusinessId)).Last();

        _api.Factus.MarkPaid(reference);
        Assert.Equal(HttpStatusCode.OK, (await _api.CreateClient().PostAsJsonAsync(club.WebhookPath, new { data = new { reference_code = reference } })).StatusCode);
        await RunJobs(club.BusinessId);
        await RunJobs(club.BusinessId, "agent.notify");

        var sessions = await ClassClub.Read<List<ClassSessionResponse>>(await club.Staff.GetAsync($"/api/classes?from={club.Date:yyyy-MM-dd}&to={club.Date:yyyy-MM-dd}"));
        var seat = sessions.Single().Seats.Single(s => s.Id == second.Id);
        Assert.Equal(EnrollmentStatus.Confirmed, seat.Status);
        Assert.Equal(ClassClub.GroupPrice / 2, seat.Paid);
        var cash = await club.Staff.GetFromJsonAsync<JsonElement>("/api/cash-movements?category=class");
        Assert.Equal(1, cash.GetProperty("total").GetInt32());
        Assert.Equal("Pago QR de clase", cash.GetProperty("items")[0].GetProperty("concept").GetString());
        var sent = _api.Webhook.Sent.Last(s => s.Event == "payment.settled" && s.Body.GetProperty("businessId").GetGuid() == club.BusinessId);
        Assert.Equal("Luis", sent.Body.GetProperty("customer").GetProperty("name").GetString());
        Assert.Equal(SecondPhone, sent.Body.GetProperty("customer").GetProperty("phone").GetString());
        Assert.Equal(ClassClub.GroupPrice / 2, sent.Body.GetProperty("booking").GetProperty("pending").GetInt32());
    }

    [Fact]
    public async Task Frees_the_court_and_the_instructor_when_the_advance_is_not_paid_in_time()
    {
        var club = await ClassClub.CreateAsync(_api);
        await club.AgentBookAsync(club.Request(club.IndividualOfferId));

        _api.Clock.Advance(TimeSpan.FromMinutes(25));
        var day = await club.AgentDayAsync();
        var again = await club.AgentBookAsync(club.Request(club.IndividualOfferId, SecondPhone, "Luis"));

        Assert.Contains(day.Slots, s => s.Hour == ClassClub.Hour);
        Assert.Equal(HttpStatusCode.Created, again.StatusCode);
        var bookings = await ClassClub.Read<List<BookingResponse>>(await club.Staff.GetAsync($"/api/bookings?from={club.Date:yyyy-MM-dd}&to={club.Date:yyyy-MM-dd}"));
        Assert.Equal(1, bookings.Count(b => b.Status == BookingStatus.Confirmed));
        Assert.Equal(1, bookings.Count(b => b.Status == BookingStatus.Cancelled));
    }

    [Fact]
    public async Task Releases_an_unpaid_seat_through_the_expiry_job_without_anyone_asking()
    {
        var club = await ClassClub.CreateAsync(_api);
        await club.AgentBookAsync(club.Request(club.IndividualOfferId));

        _api.Clock.Advance(TimeSpan.FromMinutes(25));
        await RunJobs(club.BusinessId, ClassServiceJobTypes.Expire);

        var sessions = await ClassClub.Read<List<ClassSessionResponse>>(await club.Staff.GetAsync($"/api/classes?from={club.Date:yyyy-MM-dd}&to={club.Date:yyyy-MM-dd}"));
        Assert.Equal(ClassSessionStatus.Cancelled, sessions.Single().Status);
        Assert.All(sessions.Single().Seats, seat => Assert.Equal(EnrollmentStatus.Cancelled, seat.Status));
    }

    [Fact]
    public async Task Abandons_the_unpaid_charge_and_the_seat_when_the_payment_check_runs_after_the_hold()
    {
        var club = await ClassClub.CreateAsync(_api);
        await club.AgentBookAsync(club.Request(club.IndividualOfferId));

        _api.Clock.Advance(TimeSpan.FromMinutes(25));
        await RunJobs(club.BusinessId, "payment.verify");

        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal(PaymentStatus.Failed, (await db.BookingPayments.IgnoreQueryFilters().SingleAsync(p => p.BusinessId == club.BusinessId)).Status);
        Assert.Equal(EnrollmentStatus.Cancelled, (await db.ClassEnrollments.IgnoreQueryFilters().SingleAsync(e => e.BusinessId == club.BusinessId)).Status);
    }

    [Fact]
    public async Task Releases_the_seat_and_the_court_when_the_payment_provider_is_down()
    {
        var club = await ClassClub.CreateAsync(_api);
        _api.Factus.IsDown = true;

        var response = await club.AgentBookAsync(club.Request(club.IndividualOfferId));
        _api.Factus.IsDown = false;
        var retry = await club.AgentBookAsync(club.Request(club.IndividualOfferId));

        Assert.Equal(HttpStatusCode.BadGateway, response.StatusCode);
        Assert.Equal(HttpStatusCode.Created, retry.StatusCode);
    }

    [Fact]
    public async Task Flags_a_payment_that_arrives_after_the_student_cancelled()
    {
        var club = await ClassClub.CreateAsync(_api);
        var booking = await ClassClub.Read<AgentClassBookingResponse>(await club.AgentBookAsync(club.Request(club.IndividualOfferId)));
        var reference = (await References(club.BusinessId)).Single();
        await ClassClub.Post(club.Agent, $"/api/agent/classes/bookings/{booking.Id}/cancel", new AgentPhoneRequest(ClassClub.Phone));

        _api.Factus.MarkPaid(reference);
        await _api.CreateClient().PostAsJsonAsync(club.WebhookPath, new { data = new { reference_code = reference } });
        await RunJobs(club.BusinessId);

        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal(PaymentStatus.NeedsReview, (await db.BookingPayments.IgnoreQueryFilters().SingleAsync(p => p.Reference == reference)).Status);
        Assert.Equal(EnrollmentStatus.Cancelled, (await db.ClassEnrollments.IgnoreQueryFilters().SingleAsync(e => e.Id == booking.Id)).Status);
    }

    [Fact]
    public async Task Cancels_one_seat_of_a_group_and_keeps_the_class_for_the_rest()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        var first = await ClassClub.Read<AgentClassBookingResponse>(await club.AgentBookAsync(club.Request(club.GroupOfferId)));
        await club.AgentBookAsync(club.Request(club.GroupOfferId, SecondPhone, "Luis"));

        var response = await ClassClub.Post(club.Agent, $"/api/agent/classes/bookings/{first.Id}/cancel", new AgentPhoneRequest(ClassClub.Phone));
        var sessions = await ClassClub.Read<List<ClassSessionResponse>>(await club.Staff.GetAsync($"/api/classes?from={club.Date:yyyy-MM-dd}&to={club.Date:yyyy-MM-dd}"));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(ClassSessionStatus.Open, sessions.Single().Status);
        Assert.Equal(["Luis"], sessions.Single().Seats.Where(s => s.Status != EnrollmentStatus.Cancelled).Select(s => s.CustomerName));
        var bookings = await ClassClub.Read<List<BookingResponse>>(await club.Staff.GetAsync($"/api/bookings?from={club.Date:yyyy-MM-dd}&to={club.Date:yyyy-MM-dd}"));
        Assert.Equal("Luis", Assert.Single(bookings).CustomerName);
        Assert.Equal(BookingStatus.Confirmed, bookings.Single().Status);
    }

    [Fact]
    public async Task Frees_the_court_when_the_last_student_cancels()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        var only = await ClassClub.Read<AgentClassBookingResponse>(await club.AgentBookAsync(club.Request(club.IndividualOfferId)));

        await ClassClub.Post(club.Agent, $"/api/agent/classes/bookings/{only.Id}/cancel", new AgentPhoneRequest(ClassClub.Phone));
        var booking = await ClassClub.Post(club.Staff, "/api/bookings", new BookingRequest(club.CourtId, club.Date, ClassClub.Hour, ClassClub.Hour + 1, "Otro", "573009998877", null));

        Assert.Equal(HttpStatusCode.Created, booking.StatusCode);
        Assert.Contains((await club.AgentDayAsync()).Slots, s => s.Hour == ClassClub.Hour + 1);
    }

    [Fact]
    public async Task Refuses_to_cancel_with_another_phone_or_twice()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        var booking = await ClassClub.Read<AgentClassBookingResponse>(await club.AgentBookAsync(club.Request(club.IndividualOfferId)));

        var stranger = await ClassClub.Post(club.Agent, $"/api/agent/classes/bookings/{booking.Id}/cancel", new AgentPhoneRequest(SecondPhone));
        await ClassClub.Post(club.Agent, $"/api/agent/classes/bookings/{booking.Id}/cancel", new AgentPhoneRequest(ClassClub.Phone));
        var twice = await ClassClub.Post(club.Agent, $"/api/agent/classes/bookings/{booking.Id}/cancel", new AgentPhoneRequest(ClassClub.Phone));

        Assert.Equal(HttpStatusCode.NotFound, stranger.StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, twice.StatusCode);
    }

    [Fact]
    public async Task Refuses_an_agent_cancellation_inside_the_notice_window_but_lets_staff_cancel()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        var booking = await ClassClub.Read<AgentClassBookingResponse>(await club.AgentBookAsync(club.Request(club.IndividualOfferId)));
        var startUtc = new DateTimeOffset(club.Date.ToDateTime(new TimeOnly(ClassClub.Hour, 0)), TimeSpan.Zero).AddHours(5);

        _api.Clock.Advance(startUtc.AddHours(-1) - DateTimeOffset.UtcNow);
        var late = await ClassClub.Post(club.Agent, $"/api/agent/classes/bookings/{booking.Id}/cancel", new AgentPhoneRequest(ClassClub.Phone));
        var staff = await club.Staff.DeleteAsync($"/api/classes/enrollments/{booking.Id}");

        Assert.Equal("CANCELLATION_TOO_LATE", await ClassClub.CodeOf(late));
        Assert.Equal(HttpStatusCode.NoContent, staff.StatusCode);
    }

    [Fact]
    public async Task Cancels_a_whole_session_from_the_staff_side()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        await club.AgentBookAsync(club.Request(club.GroupOfferId));
        await club.AgentBookAsync(club.Request(club.GroupOfferId, SecondPhone, "Luis"));
        var session = (await ClassClub.Read<List<ClassSessionResponse>>(await club.Staff.GetAsync($"/api/classes?from={club.Date:yyyy-MM-dd}&to={club.Date:yyyy-MM-dd}"))).Single();

        var response = await club.Staff.PostAsync($"/api/classes/sessions/{session.Id}/cancel", null);
        var after = (await ClassClub.Read<List<ClassSessionResponse>>(await club.Staff.GetAsync($"/api/classes?from={club.Date:yyyy-MM-dd}&to={club.Date:yyyy-MM-dd}"))).Single();
        var again = await club.Staff.PostAsync($"/api/classes/sessions/{session.Id}/cancel", null);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(ClassSessionStatus.Cancelled, after.Status);
        Assert.All(after.Seats, seat => Assert.Equal(EnrollmentStatus.Cancelled, seat.Status));
        Assert.Equal(HttpStatusCode.Conflict, again.StatusCode);
        Assert.Contains((await club.AgentDayAsync()).Slots, s => s.Hour == ClassClub.Hour);
    }

    [Fact]
    public async Task Keeps_class_holders_out_of_the_agent_booking_endpoints_and_staff_status_changes()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        await club.AgentBookAsync(club.Request(club.IndividualOfferId));
        var holder = (await ClassClub.Read<List<BookingResponse>>(await club.Staff.GetAsync($"/api/bookings?from={club.Date:yyyy-MM-dd}&to={club.Date:yyyy-MM-dd}"))).Single();

        var upcoming = await ClassClub.Post(club.Agent, "/api/agent/bookings/lookup", new { phone = ClassClub.Phone });
        var cancel = await ClassClub.Post(club.Agent, $"/api/agent/bookings/{holder.Id}/cancel", new { phone = ClassClub.Phone });
        var status = await ClassClub.Post(club.Staff, $"/api/bookings/{holder.Id}/status", new BookingStatusRequest(BookingStatus.Cancelled));

        Assert.Equal("[]", (await upcoming.Content.ReadAsStringAsync()).Trim());
        Assert.Equal(HttpStatusCode.NotFound, cancel.StatusCode);
        Assert.Equal("CLASS_BOOKING", await ClassClub.CodeOf(status));
    }

    [Fact]
    public async Task Lists_the_upcoming_classes_of_a_student_for_the_agent()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        await club.AgentBookAsync(club.Request(club.GroupOfferId));

        var list = await ClassClub.Read<List<AgentClassBookingResponse>>(await ClassClub.Post(club.Agent, "/api/agent/classes/bookings/lookup", new AgentPhoneRequest(ClassClub.Phone)));
        var none = await ClassClub.Read<List<AgentClassBookingResponse>>(await ClassClub.Post(club.Agent, "/api/agent/classes/bookings/lookup", new AgentPhoneRequest(SecondPhone)));

        var item = Assert.Single(list);
        Assert.Equal(ClassClub.GroupCapacity - 1, item.SeatsLeft);
        Assert.Empty(none);
    }

    [Fact]
    public async Task Repeats_the_same_booking_once_when_the_idempotency_key_is_reused()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);
        var key = Guid.NewGuid().ToString();
        HttpRequestMessage Message() => new(HttpMethod.Post, "/api/agent/classes/bookings")
        {
            Content = JsonContent.Create(club.Request(club.GroupOfferId), options: ClassClub.Json),
            Headers = { { "Idempotency-Key", key } }
        };

        var first = await club.Agent.SendAsync(Message());
        var second = await club.Agent.SendAsync(Message());
        var sessions = await ClassClub.Read<List<ClassSessionResponse>>(await club.Staff.GetAsync($"/api/classes?from={club.Date:yyyy-MM-dd}&to={club.Date:yyyy-MM-dd}"));

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.Created, second.StatusCode);
        Assert.Single(sessions.Single().Seats);
    }

    [Fact]
    public async Task Blocks_the_agent_class_endpoints_while_the_subscription_is_blocked()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);

        _api.Clock.Advance(TimeSpan.FromDays(21));
        var response = await club.Agent.GetAsync("/api/agent/classes/instructors");

        Assert.Equal(HttpStatusCode.PaymentRequired, response.StatusCode);
    }

    [Fact]
    public async Task Limits_the_staff_session_list_to_a_month()
    {
        var club = await ClassClub.CreateAsync(_api, advancePercentage: 0);

        var response = await club.Staff.GetAsync($"/api/classes?from={club.Date:yyyy-MM-dd}&to={club.Date.AddDays(45):yyyy-MM-dd}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private async Task<List<string>> References(Guid businessId)
    {
        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return await db.BookingPayments.IgnoreQueryFilters().Where(p => p.BusinessId == businessId).OrderBy(p => p.CreatedAt).Select(p => p.Reference).ToListAsync();
    }

    private async Task RunJobs(Guid businessId, string? type = null)
    {
        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var runner = _api.Services.GetRequiredService<JobRunner>();
        var jobs = await db.BackgroundJobs.Where(j => j.BusinessId == businessId && j.Status == JobStatus.Pending && (type == null || j.Type == type)).ToListAsync();
        foreach (var job in jobs)
        {
            await runner.RunAsync(job, default);
            Assert.Equal(JobStatus.Succeeded, job.Status);
        }
    }

    private static class ClassServiceJobTypes
    {
        public const string Expire = Sportta.Api.Services.ClassService.ExpireJobType;
    }
}
