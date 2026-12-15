using System.Net.Http.Json;
using System.Text.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Infrastructure.Json;
using Sportta.Api.Models;

namespace Sportta.Api.Tests;

public sealed class ClassClub
{
    public const string Password = "a-long-test-password";
    public const string Phone = "573001112233";
    public const int Hour = 10;
    public const int IndividualPrice = 60_000;
    public const int GroupPrice = 40_000;
    public const int GroupCapacity = 4;

    public static readonly JsonSerializerOptions Json = CreateJson();

    private ClassClub()
    {
    }

    public ApiFactory Api { get; private init; } = null!;
    public Guid BusinessId { get; private init; }
    public HttpClient Staff { get; private init; } = null!;
    public HttpClient Agent { get; private init; } = null!;
    public Guid CourtId { get; private set; }
    public Guid InstructorId { get; private set; }
    public Guid IndividualOfferId { get; private set; }
    public Guid GroupOfferId { get; private set; }
    public string WebhookPath { get; private set; } = "";
    public DateOnly Date { get; } = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(2);

    public static async Task<ClassClub> CreateAsync(ApiFactory api, int advancePercentage = 50, bool withInstructor = true)
    {
        var username = $"user.{Guid.NewGuid():N}"[..20];
        var created = await api.CreateBusinessAsync(username, Password);
        var staff = await api.SignedInAsync(username, Password);
        var agent = api.CreateClient();
        agent.DefaultRequestHeaders.Add(AgentAuthentication.Header, created.AgentToken);
        var club = new ClassClub { Api = api, BusinessId = created.BusinessId, Staff = staff, Agent = agent };
        await club.SetUpAsync(advancePercentage, withInstructor);
        return club;
    }

    public async Task<Guid> CreateCourtAsync(string name, string category, Guid? policyId = null)
    {
        var response = await Post(Staff, "/api/courts", new CourtRequest(name, category, 50_000, policyId));
        response.EnsureSuccessStatusCode();
        return (await Read<CourtResponse>(response)).Id;
    }

    public async Task<Guid> CreateInstructorAsync(string name = "Laura Gómez", string category = "Pádel", bool withPhoto = true)
    {
        var response = await Staff.PostAsJsonAsync("/api/instructors", new InstructorRequest(name, "Ex jugadora profesional.", category, false));
        response.EnsureSuccessStatusCode();
        var id = (await Read<InstructorResponse>(response)).Id;
        if (withPhoto)
            await UploadPhotoAsync(id);
        return id;
    }

    public async Task<HttpResponseMessage> UploadPhotoAsync(Guid instructorId)
    {
        var form = new MultipartFormDataContent
        {
            { new ByteArrayContent(TestImages.Png(300, 300)), "file", "profe.png" },
            { new StringContent("instructor"), "ownerType" },
            { new StringContent(instructorId.ToString()), "ownerId" }
        };
        return await Staff.PostAsync("/api/images", form);
    }

    public Task<HttpResponseMessage> SetOffersAsync(Guid instructorId, params OfferRequest[] offers) =>
        Staff.PutAsJsonAsync($"/api/instructors/{instructorId}/offers", new InstructorOffersRequest(offers));

    public Task<HttpResponseMessage> SetScheduleAsync(Guid instructorId, IReadOnlyList<AvailabilityWindowRequest> windows, params DateOnly[] daysOff) =>
        Staff.PutAsJsonAsync($"/api/instructors/{instructorId}/schedule", new InstructorScheduleRequest(windows, daysOff));

    public static IReadOnlyList<AvailabilityWindowRequest> EveryDay(int start = 9, int end = 13) =>
        [.. Enum.GetValues<DayOfWeek>().Select(day => new AvailabilityWindowRequest(day, start, end))];

    public Task<HttpResponseMessage> ActivateAsync(Guid instructorId, string name = "Laura Gómez", string category = "Pádel") =>
        Staff.PutAsJsonAsync($"/api/instructors/{instructorId}", new InstructorRequest(name, "Ex jugadora profesional.", category, true));

    public ClassEnrollRequest Request(Guid offerId, string phone = Phone, string? name = "Ana Pérez", int hour = Hour, DateOnly? date = null, Guid? instructor = null) =>
        new(instructor ?? InstructorId, offerId, date ?? Date, hour, phone, name);

    public Task<HttpResponseMessage> AgentBookAsync(ClassEnrollRequest request) => Post(Agent, "/api/agent/classes/bookings", request);

    public Task<HttpResponseMessage> StaffEnrollAsync(ClassEnrollRequest request) => Post(Staff, "/api/classes/enrollments", request);

    public async Task<ClassDayResponse> AgentDayAsync(DateOnly? date = null, Guid? instructor = null) =>
        (await Agent.GetFromJsonAsync<ClassDayResponse>($"/api/agent/classes/availability?instructorId={instructor ?? InstructorId}&date={(date ?? Date):yyyy-MM-dd}", Json))!;

    public static Task<HttpResponseMessage> Post(HttpClient client, string url, object body)
    {
        var message = new HttpRequestMessage(HttpMethod.Post, url) { Content = JsonContent.Create(body, options: Json) };
        message.Headers.Add(IdempotencyFilter.Header, Guid.NewGuid().ToString());
        return client.SendAsync(message);
    }

    public static async Task<T> Read<T>(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<T>(Json))!;

    public static async Task<string?> CodeOf(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString();

    private async Task SetUpAsync(int advancePercentage, bool withInstructor)
    {
        (await Staff.PutAsJsonAsync("/api/availability/schedule", new
        {
            maxDaysAhead = 30,
            week = new[] { "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday" }
                .Select(weekday => new { weekday, isActive = true, opensAt = "08:00", closesAt = "22:00" })
        })).EnsureSuccessStatusCode();
        var gateway = await Staff.PutAsJsonAsync("/api/payment-gateway", new GatewayRequest("club@example.com", "secret"));
        gateway.EnsureSuccessStatusCode();
        WebhookPath = new Uri((await gateway.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("webhookUrl").GetString()!).PathAndQuery;
        Guid? policy = null;
        if (advancePercentage > 0)
        {
            var created = await Post(Staff, "/api/payment-policies", new PaymentPolicyRequest("Anticipo", advancePercentage));
            created.EnsureSuccessStatusCode();
            policy = (await Read<PaymentPolicyResponse>(created)).Id;
        }

        CourtId = await CreateCourtAsync("Cancha 1", "Pádel", policy);
        if (!withInstructor)
            return;
        InstructorId = await CreateInstructorAsync();
        var offers = await Read<InstructorResponse>(await SetOffersAsync(InstructorId,
            new OfferRequest(null, ClassKind.Individual, IndividualPrice, 1, true),
            new OfferRequest(null, ClassKind.Group, GroupPrice, GroupCapacity, true)));
        IndividualOfferId = offers.Offers.Single(o => o.Kind == ClassKind.Individual).Id;
        GroupOfferId = offers.Offers.Single(o => o.Kind == ClassKind.Group).Id;
        (await SetScheduleAsync(InstructorId, EveryDay())).EnsureSuccessStatusCode();
        (await ActivateAsync(InstructorId)).EnsureSuccessStatusCode();
    }

    private static JsonSerializerOptions CreateJson()
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        JsonSetup.Configure(options);
        return options;
    }
}
