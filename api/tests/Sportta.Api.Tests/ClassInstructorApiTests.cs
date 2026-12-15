using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Tests;

public class ClassInstructorApiTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory _api;

    public ClassInstructorApiTests(ApiFactory api)
    {
        _api = api;
        _api.Clock.Reset();
    }

    [Fact]
    public async Task Creates_an_instructor_inactive_and_lists_what_is_missing()
    {
        var club = await ClassClub.CreateAsync(_api, withInstructor: false);
        var id = await club.CreateInstructorAsync(withPhoto: false);

        var instructor = await ClassClub.Read<InstructorResponse>(await club.Staff.GetAsync($"/api/instructors/{id}"));

        Assert.False(instructor.IsActive);
        Assert.Null(instructor.Photo);
        Assert.Contains("Sube la foto del profe.", instructor.Missing);
        Assert.Contains("Agrega al menos una clase con precio.", instructor.Missing);
        Assert.Contains("Define el horario semanal del profe.", instructor.Missing);
    }

    [Fact]
    public async Task Refuses_to_activate_an_instructor_without_photo_and_says_why()
    {
        var club = await ClassClub.CreateAsync(_api, withInstructor: false);
        var id = await club.CreateInstructorAsync(withPhoto: false);
        await club.SetOffersAsync(id, new OfferRequest(null, ClassKind.Individual, 50_000, 1, true));
        await club.SetScheduleAsync(id, ClassClub.EveryDay());

        var response = await club.ActivateAsync(id);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("INSTRUCTOR_INCOMPLETE", body.GetProperty("code").GetString());
        Assert.Equal(["Sube la foto del profe."], body.GetProperty("missing").EnumerateArray().Select(e => e.GetString()));
    }

    [Fact]
    public async Task Activates_an_instructor_that_has_photo_offers_and_schedule()
    {
        var club = await ClassClub.CreateAsync(_api);

        var instructor = await ClassClub.Read<InstructorResponse>(await club.Staff.GetAsync($"/api/instructors/{club.InstructorId}"));

        Assert.True(instructor.IsActive);
        Assert.NotNull(instructor.Photo);
        Assert.Empty(instructor.Missing);
        Assert.Equal(2, instructor.Offers.Count);
        Assert.Equal(7, instructor.Windows.Count);
    }

    [Fact]
    public async Task Requires_active_courts_of_the_instructor_category()
    {
        var club = await ClassClub.CreateAsync(_api, withInstructor: false);
        var id = await club.CreateInstructorAsync(category: "Tenis");
        await club.SetOffersAsync(id, new OfferRequest(null, ClassKind.Individual, 50_000, 1, true));
        await club.SetScheduleAsync(id, ClassClub.EveryDay());

        var response = await club.ActivateAsync(id, category: "Tenis");

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Contains("No hay canchas activas de Tenis.", (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("missing").EnumerateArray().Select(e => e.GetString()));
    }

    [Fact]
    public async Task Replaces_the_photo_when_a_new_one_is_uploaded_and_removes_the_old_file()
    {
        var club = await ClassClub.CreateAsync(_api);
        var before = await ClassClub.Read<InstructorResponse>(await club.Staff.GetAsync($"/api/instructors/{club.InstructorId}"));

        var response = await club.UploadPhotoAsync(club.InstructorId);
        var after = await ClassClub.Read<InstructorResponse>(await club.Staff.GetAsync($"/api/instructors/{club.InstructorId}"));
        await RunDeleteJobs(club.BusinessId);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.NotEqual(before.Photo!.Id, after.Photo!.Id);
        Assert.NotEmpty(_api.Images.Deleted);
    }

    [Fact]
    public async Task Refuses_to_delete_the_photo_of_an_active_instructor()
    {
        var club = await ClassClub.CreateAsync(_api);
        var instructor = await ClassClub.Read<InstructorResponse>(await club.Staff.GetAsync($"/api/instructors/{club.InstructorId}"));

        var response = await club.Staff.DeleteAsync($"/api/images/{instructor.Photo!.Id}");

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("PHOTO_REQUIRED", await ClassClub.CodeOf(response));
    }

    [Fact]
    public async Task Deletes_the_photo_of_an_inactive_instructor()
    {
        var club = await ClassClub.CreateAsync(_api, withInstructor: false);
        var id = await club.CreateInstructorAsync();
        var instructor = await ClassClub.Read<InstructorResponse>(await club.Staff.GetAsync($"/api/instructors/{id}"));

        var response = await club.Staff.DeleteAsync($"/api/images/{instructor.Photo!.Id}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    [Fact]
    public async Task Refuses_a_photo_for_an_unknown_instructor()
    {
        var club = await ClassClub.CreateAsync(_api, withInstructor: false);

        Assert.Equal(HttpStatusCode.NotFound, (await club.UploadPhotoAsync(Guid.NewGuid())).StatusCode);
    }

    [Fact]
    public async Task Rejects_overlapping_or_inverted_windows()
    {
        var club = await ClassClub.CreateAsync(_api);

        var overlapping = await club.SetScheduleAsync(club.InstructorId,
            [new(DayOfWeek.Monday, 9, 12), new(DayOfWeek.Monday, 11, 14)]);
        var inverted = await club.SetScheduleAsync(club.InstructorId, [new(DayOfWeek.Monday, 14, 9)]);

        Assert.Equal("OVERLAPPING_WINDOWS", await ClassClub.CodeOf(overlapping));
        Assert.Equal(HttpStatusCode.BadRequest, inverted.StatusCode);
    }

    [Fact]
    public async Task Accepts_two_windows_on_the_same_day_and_days_off()
    {
        var club = await ClassClub.CreateAsync(_api);
        var off = club.Date.AddDays(3);

        var response = await club.SetScheduleAsync(club.InstructorId, [new(DayOfWeek.Monday, 8, 12), new(DayOfWeek.Monday, 15, 19)], off);
        var instructor = await ClassClub.Read<InstructorResponse>(response);

        Assert.Equal(2, instructor.Windows.Count);
        Assert.Equal([off], instructor.DaysOff);
    }

    [Fact]
    public async Task Refuses_to_leave_an_active_instructor_without_schedule_or_offers()
    {
        var club = await ClassClub.CreateAsync(_api);

        var noWindows = await club.SetScheduleAsync(club.InstructorId, []);
        var noOffers = await club.SetOffersAsync(club.InstructorId);

        Assert.Equal("INSTRUCTOR_INCOMPLETE", await ClassClub.CodeOf(noWindows));
        Assert.Equal("INSTRUCTOR_INCOMPLETE", await ClassClub.CodeOf(noOffers));
    }

    [Theory]
    [InlineData(ClassKind.Individual, 2)]
    [InlineData(ClassKind.Group, 1)]
    public async Task Rejects_a_capacity_that_does_not_match_the_class_kind(ClassKind kind, int capacity)
    {
        var club = await ClassClub.CreateAsync(_api);

        var response = await club.SetOffersAsync(club.InstructorId, new OfferRequest(null, kind, 50_000, capacity, true));

        Assert.Equal("INVALID_CAPACITY", await ClassClub.CodeOf(response));
    }

    [Theory]
    [InlineData(0, 1)]
    [InlineData(1000, 13)]
    public async Task Rejects_prices_and_capacities_out_of_range(int price, int capacity)
    {
        var club = await ClassClub.CreateAsync(_api);

        var response = await club.SetOffersAsync(club.InstructorId, new OfferRequest(null, ClassKind.Group, price, capacity, true));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Updates_offers_in_place_and_deactivates_the_ones_left_out()
    {
        var club = await ClassClub.CreateAsync(_api);

        var response = await club.SetOffersAsync(club.InstructorId, new OfferRequest(club.IndividualOfferId, ClassKind.Individual, 70_000, 1, true));
        var instructor = await ClassClub.Read<InstructorResponse>(response);

        Assert.Equal(70_000, instructor.Offers.Single(o => o.Id == club.IndividualOfferId).Price);
        Assert.False(instructor.Offers.Single(o => o.Id == club.GroupOfferId).IsActive);
    }

    [Fact]
    public async Task Answers_not_found_for_an_offer_of_another_instructor()
    {
        var club = await ClassClub.CreateAsync(_api);
        var other = await ClassClub.CreateAsync(_api);

        var response = await club.SetOffersAsync(club.InstructorId, new OfferRequest(other.IndividualOfferId, ClassKind.Individual, 70_000, 1, true));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Deactivates_an_instructor_without_deleting_it()
    {
        var club = await ClassClub.CreateAsync(_api);

        var response = await club.Staff.DeleteAsync($"/api/instructors/{club.InstructorId}");
        var instructor = await ClassClub.Read<InstructorResponse>(await club.Staff.GetAsync($"/api/instructors/{club.InstructorId}"));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.False(instructor.IsActive);
    }

    [Fact]
    public async Task Lets_a_receptionist_read_but_not_change_instructors()
    {
        var club = await ClassClub.CreateAsync(_api);
        var receptionist = _api.ClientFor(club.BusinessId, "Receptionist");

        Assert.Equal(HttpStatusCode.OK, (await receptionist.GetAsync("/api/instructors")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await receptionist.PostAsJsonAsync("/api/instructors", new InstructorRequest("X", "", "Pádel", false))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await receptionist.DeleteAsync($"/api/instructors/{club.InstructorId}")).StatusCode);
    }

    [Fact]
    public async Task Keeps_instructors_private_to_their_business()
    {
        var club = await ClassClub.CreateAsync(_api);
        var other = await ClassClub.CreateAsync(_api, withInstructor: false);

        Assert.Equal(HttpStatusCode.NotFound, (await other.Staff.GetAsync($"/api/instructors/{club.InstructorId}")).StatusCode);
        Assert.Empty(await ClassClub.Read<List<InstructorResponse>>(await other.Staff.GetAsync("/api/instructors")));
    }

    [Fact]
    public async Task Shows_only_ready_instructors_to_the_agent_with_their_photo_and_offers()
    {
        var club = await ClassClub.CreateAsync(_api);
        await club.CreateInstructorAsync("Sin activar");

        var list = await ClassClub.Read<List<AgentInstructorResponse>>(await club.Agent.GetAsync("/api/agent/classes/instructors"));

        var item = Assert.Single(list);
        Assert.Equal("Laura Gómez", item.Name);
        Assert.StartsWith("https://img.test/", item.PhotoUrl);
        Assert.Equal([ClassKind.Individual, ClassKind.Group], item.Offers.Select(o => o.Kind));
        Assert.Equal(ClassClub.GroupCapacity, item.Offers.Single(o => o.Kind == ClassKind.Group).Capacity);
    }

    private async Task RunDeleteJobs(Guid businessId)
    {
        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var runner = _api.Services.GetRequiredService<JobRunner>();
        foreach (var job in await db.BackgroundJobs.Where(j => j.BusinessId == businessId && j.Type == ImageService.DeleteJobType && j.Status == JobStatus.Pending).ToListAsync())
            await runner.RunAsync(job, default);
    }
}
