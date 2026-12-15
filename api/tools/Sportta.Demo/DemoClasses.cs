using System.Net.Http.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Models;

namespace Sportta.Demo;

public static class DemoClasses
{
    public static async Task SeedAsync(HttpClient staff)
    {
        var laura = await CreateInstructorAsync(staff, "Laura Gómez", "Ex jugadora profesional con 10 años enseñando pádel a todos los niveles.", 60_000, 35_000);
        var carlos = await CreateInstructorAsync(staff, "Carlos Ruiz", "Entrenador certificado, especialista en técnica de volea y bandeja.", 70_000, 40_000);
        var date = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(1);
        var lauraOffers = (await Get(staff, laura)).Offers;
        var carlosOffers = (await Get(staff, carlos)).Offers;
        await EnrollAsync(staff, laura, lauraOffers.Single(o => o.Kind == ClassKind.Group).Id, date, 10, "573101112233", "Mariana Torres");
        await EnrollAsync(staff, laura, lauraOffers.Single(o => o.Kind == ClassKind.Group).Id, date, 10, "573102223344", "Andrés Silva");
        await EnrollAsync(staff, carlos, carlosOffers.Single(o => o.Kind == ClassKind.Individual).Id, date.AddDays(1), 11, "573103334455", "Camila Rojas");
    }

    private static async Task<Guid> CreateInstructorAsync(HttpClient staff, string name, string bio, int individual, int group)
    {
        var created = await staff.PostAsJsonAsync("/api/instructors", new InstructorRequest(name, bio, "Pádel", false));
        created.EnsureSuccessStatusCode();
        var id = (await created.Content.ReadFromJsonAsync<InstructorResponse>())!.Id;
        var form = new MultipartFormDataContent
        {
            { new ByteArrayContent(Png), "file", "profe.png" },
            { new StringContent("instructor"), "ownerType" },
            { new StringContent(id.ToString()), "ownerId" }
        };
        (await staff.PostAsync("/api/images", form)).EnsureSuccessStatusCode();
        (await staff.PutAsJsonAsync($"/api/instructors/{id}/offers", new InstructorOffersRequest(
        [
            new OfferRequest(null, ClassKind.Individual, individual, 1, true),
            new OfferRequest(null, ClassKind.Group, group, 4, true)
        ]))).EnsureSuccessStatusCode();
        var windows = Enum.GetValues<DayOfWeek>().SelectMany(day => new[] { new AvailabilityWindowRequest(day, 9, 13), new AvailabilityWindowRequest(day, 16, 20) }).ToList();
        (await staff.PutAsJsonAsync($"/api/instructors/{id}/schedule", new InstructorScheduleRequest(windows, []))).EnsureSuccessStatusCode();
        (await staff.PutAsJsonAsync($"/api/instructors/{id}", new InstructorRequest(name, bio, "Pádel", true))).EnsureSuccessStatusCode();
        return id;
    }

    private static async Task<InstructorResponse> Get(HttpClient staff, Guid id) =>
        (await staff.GetFromJsonAsync<InstructorResponse>($"/api/instructors/{id}", Json))!;

    private static async Task EnrollAsync(HttpClient staff, Guid instructor, Guid offer, DateOnly date, int hour, string phone, string name)
    {
        using var message = new HttpRequestMessage(HttpMethod.Post, "/api/classes/enrollments")
        {
            Content = JsonContent.Create(new ClassEnrollRequest(instructor, offer, date, hour, phone, name))
        };
        message.Headers.Add(IdempotencyFilter.Header, Guid.NewGuid().ToString());
        (await staff.SendAsync(message)).EnsureSuccessStatusCode();
    }

    private static readonly System.Text.Json.JsonSerializerOptions Json = Create();

    private static System.Text.Json.JsonSerializerOptions Create()
    {
        var options = new System.Text.Json.JsonSerializerOptions(System.Text.Json.JsonSerializerDefaults.Web);
        Sportta.Api.Infrastructure.Json.JsonSetup.Configure(options);
        return options;
    }

    private static readonly byte[] Png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 1, 0x2C, 0, 0, 1, 0x2C, 8, 6, 0, 0, 0, 0, 0, 0, 0];
}
