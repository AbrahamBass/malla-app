using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Models;

namespace Sportta.Api.Tests;

public class PublicProfileApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private const string Description = "Cuatro canchas de pádel con luz LED y parqueadero.";
    private readonly ApiFactory _api;

    public PublicProfileApiTests(ApiFactory api) => _api = api;

    [Fact]
    public async Task Starts_empty_and_lists_what_is_missing_to_publish()
    {
        var (_, staff, _) = await NewBusiness();

        var profile = await staff.GetFromJsonAsync<PublicProfileResponse>("/api/public-profile");

        Assert.False(profile!.IsPublished);
        Assert.False(profile.CanPublish);
        Assert.Null(profile.PublicUrl);
        Assert.Contains("Escribe la ciudad.", profile.Missing);
        Assert.Contains("Escribe la dirección.", profile.Missing);
        Assert.Contains(profile.Missing, m => m.StartsWith("Escribe una descripción"));
        Assert.Contains(profile.Missing, m => m.StartsWith("Escribe el WhatsApp"));
        Assert.Contains("Agrega una foto a la cancha Cancha 1.", profile.Missing);
        Assert.Equal("club", profile.Slug);
        var court = Assert.Single(profile.Courts);
        Assert.True(court.ShowOnLanding);
        Assert.Empty(court.Photos);
    }

    [Fact]
    public async Task Saves_a_draft_with_partial_data_and_normalizes_the_whatsapp_number()
    {
        var (_, staff, _) = await NewBusiness();

        var response = await Save(staff, Request(city: " Bogotá ", whatsapp: "300 123 4567", published: false, address: "", description: ""));
        var profile = await response.Content.ReadFromJsonAsync<PublicProfileResponse>();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("Bogotá", profile!.City);
        Assert.Equal("573001234567", profile.Whatsapp);
        Assert.Equal("Bogotá", (await staff.GetFromJsonAsync<PublicProfileResponse>("/api/public-profile"))!.City);
    }

    [Fact]
    public async Task Refuses_to_publish_an_incomplete_profile_and_says_why()
    {
        var (_, staff, _) = await NewBusiness();

        var response = await Save(staff, Request(published: true, whatsapp: "12"));
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("PROFILE_INCOMPLETE", body.GetProperty("code").GetString());
        var missing = body.GetProperty("missing").EnumerateArray().Select(e => e.GetString()).ToList();
        Assert.Contains("Agrega una foto a la cancha Cancha 1.", missing);
        Assert.Contains(missing, m => m!.StartsWith("Escribe el WhatsApp"));
    }

    [Fact]
    public async Task Publishes_once_everything_is_complete()
    {
        var (_, staff, court) = await NewBusiness();
        var city = NewCity();
        await Upload(staff, court);

        var response = await Save(staff, Request(city: city, published: true));
        var profile = await response.Content.ReadFromJsonAsync<PublicProfileResponse>();

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(profile!.IsPublished);
        Assert.True(profile.CanPublish);
        Assert.Empty(profile.Missing);
        Assert.Equal($"http://localhost:4321/centros/{Slugs.Of(city)}/club", profile.PublicUrl);
        Assert.Single(Assert.Single(profile.Courts).Photos);
    }

    [Fact]
    public async Task Lets_the_center_unpublish_at_any_time()
    {
        var (_, staff, court) = await NewBusiness();
        await Upload(staff, court);
        await Save(staff, Request(city: NewCity(), published: true));

        var profile = await (await Save(staff, Request(city: "Cali", published: false, address: "", description: "")))
            .Content.ReadFromJsonAsync<PublicProfileResponse>();

        Assert.False(profile!.IsPublished);
        Assert.Null(profile.PublicUrl);
    }

    [Fact]
    public async Task Adds_a_suffix_when_two_centers_with_the_same_name_share_a_city()
    {
        var city = NewCity();
        var (_, first, _) = await NewBusiness();
        var (_, second, _) = await NewBusiness();

        var one = await (await Save(first, Request(city: city, published: false))).Content.ReadFromJsonAsync<PublicProfileResponse>();
        var two = await (await Save(second, Request(city: city, published: false))).Content.ReadFromJsonAsync<PublicProfileResponse>();

        Assert.Equal("club", one!.Slug);
        Assert.Equal("club-2", two!.Slug);
    }

    [Fact]
    public async Task Keeps_the_slug_stable_across_saves()
    {
        var (_, staff, _) = await NewBusiness();
        var city = NewCity();

        var first = await (await Save(staff, Request(city: city, published: false))).Content.ReadFromJsonAsync<PublicProfileResponse>();
        var second = await (await Save(staff, Request(city: city, address: "Otra dirección 45", published: false))).Content.ReadFromJsonAsync<PublicProfileResponse>();

        Assert.Equal(first!.Slug, second!.Slug);
    }

    [Fact]
    public async Task Marks_a_court_without_photo_when_it_is_shown_and_stops_asking_when_it_is_hidden()
    {
        var (_, staff, court) = await NewBusiness();
        var other = await CreateCourt(staff, "Cancha 2");
        await Upload(staff, court);

        var hidden = await (await staff.PutAsJsonAsync($"/api/public-profile/courts/{other}", new CourtVisibilityRequest(false)))
            .Content.ReadFromJsonAsync<PublicProfileResponse>();
        var shown = await (await staff.PutAsJsonAsync($"/api/public-profile/courts/{other}", new CourtVisibilityRequest(true)))
            .Content.ReadFromJsonAsync<PublicProfileResponse>();

        Assert.DoesNotContain("Agrega una foto a la cancha Cancha 2.", hidden!.Missing);
        Assert.False(hidden.Courts.Single(c => c.CourtId == other).ShowOnLanding);
        Assert.Contains("Agrega una foto a la cancha Cancha 2.", shown!.Missing);
    }

    [Fact]
    public async Task Asks_to_show_at_least_one_court()
    {
        var (_, staff, court) = await NewBusiness();

        var profile = await (await staff.PutAsJsonAsync($"/api/public-profile/courts/{court}", new CourtVisibilityRequest(false)))
            .Content.ReadFromJsonAsync<PublicProfileResponse>();

        Assert.Contains("Muestra al menos una cancha en la web.", profile!.Missing);
    }

    [Fact]
    public async Task Answers_not_found_for_an_unknown_court()
    {
        var (_, staff, _) = await NewBusiness();

        var response = await staff.PutAsJsonAsync($"/api/public-profile/courts/{Guid.NewGuid()}", new CourtVisibilityRequest(false));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Does_not_expose_the_profile_of_another_business()
    {
        var (_, staff, _) = await NewBusiness();
        var (_, other, _) = await NewBusiness();
        await Save(other, Request(city: "Medellín", published: false));

        var profile = await staff.GetFromJsonAsync<PublicProfileResponse>("/api/public-profile");

        Assert.Equal("", profile!.City);
    }

    [Theory]
    [InlineData(81, 10, 30)]
    [InlineData(10, 201, 30)]
    [InlineData(10, 10, 1001)]
    public async Task Rejects_fields_that_are_too_long(int city, int address, int description)
    {
        var (_, staff, _) = await NewBusiness();

        var response = await Save(staff, Request(city: new string('c', city), address: new string('a', address), description: new string('d', description), published: false));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Forbids_a_receptionist_and_anonymous_callers()
    {
        var (created, _, _) = await NewBusiness();

        Assert.Equal(HttpStatusCode.Forbidden, (await _api.ClientFor(created.BusinessId, "Receptionist").GetAsync("/api/public-profile")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _api.CreateClient().GetAsync("/api/public-profile")).StatusCode);
    }

    [Fact]
    public async Task Lets_the_platform_owner_hide_and_show_a_center()
    {
        var (created, staff, court) = await NewBusiness();
        await Upload(staff, court);
        await Save(staff, Request(city: NewCity(), published: true));
        using var owner = await _api.OwnerClientAsync();

        var hidden = await (await owner.PostAsync($"/api/platform/businesses/{created.BusinessId}/hide-listing", null))
            .Content.ReadFromJsonAsync<PlatformBusinessDetailResponse>();
        var profile = await staff.GetFromJsonAsync<PublicProfileResponse>("/api/public-profile");
        var shown = await (await owner.PostAsync($"/api/platform/businesses/{created.BusinessId}/show-listing", null))
            .Content.ReadFromJsonAsync<PlatformBusinessDetailResponse>();

        Assert.Equal("Hidden", hidden!.Business.Listing);
        Assert.Contains(hidden.Events, e => e.Type == SubscriptionEventTypes.ListingHidden);
        Assert.True(profile!.HiddenByPlatform);
        Assert.Null(profile.PublicUrl);
        Assert.Equal("Published", shown!.Business.Listing);
    }

    [Fact]
    public async Task Stops_a_hidden_center_from_publishing_again()
    {
        var (created, staff, court) = await NewBusiness();
        await Upload(staff, court);
        await Save(staff, Request(city: NewCity(), published: false));
        using var owner = await _api.OwnerClientAsync();
        await owner.PostAsync($"/api/platform/businesses/{created.BusinessId}/hide-listing", null);

        var response = await Save(staff, Request(city: NewCity(), published: true));

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("LISTING_HIDDEN", (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString());
    }

    [Fact]
    public async Task Refuses_to_hide_a_center_that_has_no_profile()
    {
        var (created, _, _) = await NewBusiness();
        using var owner = await _api.OwnerClientAsync();

        var response = await owner.PostAsync($"/api/platform/businesses/{created.BusinessId}/hide-listing", null);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Shows_the_listing_state_in_the_platform_list()
    {
        var (created, staff, _) = await NewBusiness();
        using var owner = await _api.OwnerClientAsync();
        var before = (await owner.GetFromJsonAsync<List<PlatformBusinessResponse>>("/api/platform/businesses"))!.Single(b => b.Id == created.BusinessId);

        await Save(staff, Request(city: NewCity(), published: false));
        var after = (await owner.GetFromJsonAsync<List<PlatformBusinessResponse>>("/api/platform/businesses"))!.Single(b => b.Id == created.BusinessId);

        Assert.Equal("NotPublished", before.Listing);
        Assert.Equal("NotPublished", after.Listing);
    }

    [Theory]
    [InlineData("300 123 4567", "573001234567")]
    [InlineData("+57 300 123 4567", "573001234567")]
    [InlineData("573001234567", "573001234567")]
    [InlineData("(1) 234-5678", "12345678")]
    [InlineData(null, "")]
    [InlineData("abc", "")]
    public void Normalizes_whatsapp_numbers(string? input, string expected)
    {
        Assert.Equal(expected, PublicProfileRules.NormalizeWhatsapp(input));
    }

    [Theory]
    [InlineData("573001234567", true)]
    [InlineData("3001234567", true)]
    [InlineData("12345", false)]
    [InlineData("1234567890123456", false)]
    [InlineData("", false)]
    public void Validates_whatsapp_digits(string digits, bool expected)
    {
        Assert.Equal(expected, PublicProfileRules.IsValidWhatsapp(digits));
    }

    [Theory]
    [InlineData("Club Deportivo Los Álamos", "club-deportivo-los-alamos")]
    [InlineData("  Bogotá D.C.  ", "bogota-d-c")]
    [InlineData("Ñandú & Cía", "nandu-cia")]
    [InlineData("!!!", "centro")]
    [InlineData("", "centro")]
    public void Builds_slugs(string text, string expected)
    {
        Assert.Equal(expected, Slugs.Of(text));
    }

    [Fact]
    public void Caps_slugs_at_sixty_characters()
    {
        Assert.Equal(60, Slugs.Of(new string('a', 200)).Length);
    }

    private static string NewUsername() => $"user.{Guid.NewGuid():N}"[..20];

    private static string NewCity() => $"Ciudad {Guid.NewGuid():N}"[..16];

    private static PublicProfileRequest Request(
        string city = "Bogotá", string address = "Calle 10 # 5-20", string description = Description,
        string whatsapp = "573001234567", bool published = false) =>
        new(city, address, description, whatsapp, published);

    private static Task<HttpResponseMessage> Save(HttpClient staff, PublicProfileRequest request) =>
        staff.PutAsJsonAsync("/api/public-profile", request);

    private async Task<(CreateBusinessResponse Created, HttpClient Staff, Guid CourtId)> NewBusiness()
    {
        var username = NewUsername();
        var created = await _api.CreateBusinessAsync(username, Password);
        var staff = await _api.SignedInAsync(username, Password);
        return (created, staff, await CreateCourt(staff, "Cancha 1"));
    }

    private static async Task<Guid> CreateCourt(HttpClient staff, string name)
    {
        var message = new HttpRequestMessage(HttpMethod.Post, "/api/courts") { Content = JsonContent.Create(new CourtRequest(name, "Pádel", 50_000, null)) };
        message.Headers.Add(IdempotencyFilter.Header, Guid.NewGuid().ToString());
        var response = await staff.SendAsync(message);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<CourtResponse>())!.Id;
    }

    private static async Task Upload(HttpClient staff, Guid court)
    {
        var form = new MultipartFormDataContent
        {
            { new ByteArrayContent(TestImages.Png(100, 100)), "file", "photo.png" },
            { new StringContent("court"), "ownerType" },
            { new StringContent(court.ToString()), "ownerId" }
        };
        (await staff.PostAsync("/api/images", form)).EnsureSuccessStatusCode();
    }
}
