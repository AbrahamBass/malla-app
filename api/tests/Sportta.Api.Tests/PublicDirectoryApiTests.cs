using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using SkiaSharp;
using Sportta.Api.Contracts;
using Sportta.Api.Controllers;
using Sportta.Api.Infrastructure.Idempotency;

namespace Sportta.Api.Tests;

public class PublicDirectoryApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private readonly ApiFactory _api;

    public PublicDirectoryApiTests(ApiFactory api) => _api = api;

    [Fact]
    public async Task Creates_an_empty_draft_with_a_slug_from_the_business_name()
    {
        var club = await NewClub("Club Los Pinos");

        var profile = await club.Client.GetFromJsonAsync<JsonElement>("/api/public-profile");

        Assert.Equal("club-los-pinos", profile.GetProperty("slug").GetString());
        Assert.Equal("draft", profile.GetProperty("status").GetString());
        Assert.False(profile.GetProperty("canSubmit").GetBoolean());
        Assert.Contains("photo", Missing(profile));
    }

    [Fact]
    public async Task Gives_a_different_slug_to_a_business_with_the_same_name()
    {
        var first = await NewClub("Club Duplicado");
        var second = await NewClub("Club Duplicado");

        var one = await first.Client.GetFromJsonAsync<JsonElement>("/api/public-profile");
        var two = await second.Client.GetFromJsonAsync<JsonElement>("/api/public-profile");

        Assert.NotEqual(one.GetProperty("slug").GetString(), two.GetProperty("slug").GetString());
    }

    [Fact]
    public async Task Normalizes_the_whatsapp_number_and_the_sports()
    {
        var club = await NewClub("Club Norma");

        var saved = await Save(club, whatsapp: "315 776 1699", sports: ["Fútbol", "fútbol", "Pádel"]);

        Assert.Equal("573157761699", saved.GetProperty("whatsapp").GetString());
        Assert.Equal(2, saved.GetProperty("sports").GetArrayLength());
    }

    [Theory]
    [InlineData("123")]
    [InlineData("abc")]
    public async Task Rejects_an_invalid_whatsapp_number(string whatsapp)
    {
        var club = await NewClub("Club Invalido");

        var response = await club.Client.PutAsJsonAsync("/api/public-profile", Request(whatsapp: whatsapp));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Stores_three_sizes_of_a_photo_and_removes_them_when_deleted()
    {
        var club = await NewClub("Club Fotos");

        var uploaded = await Upload(club, Png(1200, 800));
        var photo = await uploaded.Content.ReadFromJsonAsync<JsonElement>();
        var deleted = await club.Client.DeleteAsync($"/api/public-profile/photos/{photo.GetProperty("id").GetString()}");

        Assert.Equal(HttpStatusCode.Created, uploaded.StatusCode);
        Assert.EndsWith("-400.webp", photo.GetProperty("url400").GetString());
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        Assert.DoesNotContain(_api.Photos.Files.Keys, key => key.Contains(club.Id.ToString("N")));
    }

    [Fact]
    public async Task Refuses_a_file_that_is_not_an_image()
    {
        var club = await NewClub("Club Falso");

        var response = await Upload(club, "esto no es una imagen"u8.ToArray());

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Refuses_more_than_eight_photos()
    {
        var club = await NewClub("Club Muchas Fotos");
        for (var index = 0; index < 8; index++)
            await Upload(club, Png(100, 100));

        var response = await Upload(club, Png(100, 100));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Changes_the_cover_by_reordering_the_photos()
    {
        var club = await NewClub("Club Orden");
        var first = await PhotoId(await Upload(club, Png(100, 100)));
        var second = await PhotoId(await Upload(club, Png(100, 100)));

        var response = await club.Client.PutAsJsonAsync("/api/public-profile/photos/order", new { ids = new[] { second, first } });
        var profile = await response.Content.ReadFromJsonAsync<JsonElement>();

        Assert.Equal(second, profile.GetProperty("photos")[0].GetProperty("id").GetGuid());
    }

    [Fact]
    public async Task Cannot_submit_an_incomplete_profile()
    {
        var club = await NewClub("Club Incompleto");
        await club.Client.GetAsync("/api/public-profile");

        var response = await club.Client.PostAsync("/api/public-profile/submit", null);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Publishes_only_after_the_platform_approves()
    {
        var club = await NewClub("Club Aprobado");
        await Complete(club);

        var before = await Centers(club.City);
        var id = await Submit(club);
        var pending = await Centers(club.City);
        await Platform("approve", id);
        var after = await Centers(club.City);

        Assert.Equal(0, before.GetProperty("total").GetInt32());
        Assert.Equal(0, pending.GetProperty("total").GetInt32());
        Assert.Equal(1, after.GetProperty("total").GetInt32());
    }

    [Fact]
    public async Task Shows_the_rejection_reason_and_allows_a_new_submission()
    {
        var club = await NewClub("Club Rechazado");
        await Complete(club);
        var id = await Submit(club);

        var rejected = await Platform("reject", id, new { reason = "Faltan fotos de la cancha" });
        var profile = await club.Client.GetFromJsonAsync<JsonElement>("/api/public-profile");

        Assert.Equal(HttpStatusCode.NoContent, rejected.StatusCode);
        Assert.Equal("rejected", profile.GetProperty("status").GetString());
        Assert.Equal("Faltan fotos de la cancha", profile.GetProperty("rejectionReason").GetString());
        Assert.True(profile.GetProperty("canSubmit").GetBoolean());
    }

    [Fact]
    public async Task Hides_a_published_center_when_the_business_turns_the_listing_off()
    {
        var club = await NewClub("Club Oculto");
        await Complete(club);
        await Platform("approve", await Submit(club));

        await Save(club, isListed: false);
        var hidden = await Centers(club.City);
        var detail = await _api.CreateClient().GetAsync($"/api/public/centers/{club.Slug}");

        Assert.Equal(0, hidden.GetProperty("total").GetInt32());
        Assert.Equal(HttpStatusCode.NotFound, detail.StatusCode);
    }

    [Fact]
    public async Task Stops_listing_a_center_the_platform_unpublishes()
    {
        var club = await NewClub("Club Retirado");
        await Complete(club);
        var id = await Submit(club);
        await Platform("approve", id);

        await Platform("unpublish", id);

        Assert.Equal(0, (await Centers(club.City)).GetProperty("total").GetInt32());
    }

    [Fact]
    public async Task Shows_the_public_page_of_a_center_with_courts_photos_and_links()
    {
        var club = await NewClub("Club Detalle", courtPrice: 50_000);
        await Complete(club);
        await Platform("approve", await Submit(club));

        var detail = await _api.CreateClient().GetFromJsonAsync<JsonElement>($"/api/public/centers/{club.Slug}");

        Assert.Equal("Club Detalle", detail.GetProperty("name").GetString());
        Assert.Equal("Cancha 1", detail.GetProperty("courts")[0].GetProperty("name").GetString());
        Assert.Equal(1, detail.GetProperty("photos").GetArrayLength());
        Assert.StartsWith("https://wa.me/573157761699?text=", detail.GetProperty("whatsappUrl").GetString());
        Assert.Contains("google.com/maps", detail.GetProperty("mapsUrl").GetString());
        Assert.Equal(7, detail.GetProperty("hours").GetArrayLength());
    }

    [Fact]
    public async Task Does_not_expose_private_data_in_the_public_endpoints()
    {
        var club = await NewClub("Club Privado");
        await Complete(club);
        await Platform("approve", await Submit(club));

        var list = await _api.CreateClient().GetStringAsync($"/api/public/centers?city={club.City}");
        var detail = await _api.CreateClient().GetStringAsync($"/api/public/centers/{club.Slug}");

        foreach (var text in new[] { list, detail })
        {
            Assert.DoesNotContain(club.Id.ToString(), text, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain("businessId", text, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain("owner", text, StringComparison.OrdinalIgnoreCase);
        }
    }

    [Fact]
    public async Task Filters_by_sport_and_text_and_pages_the_results()
    {
        var city = $"Ciudad {Guid.NewGuid():N}"[..14];
        var padel = await NewClub("Padel Center", city: city);
        var futbol = await NewClub("Futbol Center", city: city);
        await Complete(padel, sports: ["Pádel"]);
        await Complete(futbol, sports: ["Fútbol 5"]);
        await Platform("approve", await Submit(padel));
        await Platform("approve", await Submit(futbol));

        var bySport = await Centers(city, "sport=padel");
        var bySportAccent = await Centers(city, "sport=fútbol");
        var byText = await Centers(city, "q=center");
        var paged = await Centers(city, "pageSize=1&page=2");

        Assert.Equal("padel-center", bySport.GetProperty("items")[0].GetProperty("slug").GetString());
        Assert.Equal(1, bySportAccent.GetProperty("total").GetInt32());
        Assert.Equal(2, byText.GetProperty("total").GetInt32());
        Assert.Equal(2, paged.GetProperty("total").GetInt32());
        Assert.Equal(1, paged.GetProperty("items").GetArrayLength());
    }

    [Fact]
    public async Task Lists_the_cities_that_have_published_centers()
    {
        var city = $"Ciudad {Guid.NewGuid():N}"[..14];
        var club = await NewClub("Club Ciudades", city: city);
        await Complete(club);
        await Platform("approve", await Submit(club));

        var cities = await _api.CreateClient().GetFromJsonAsync<JsonElement>("/api/public/cities");

        Assert.Contains(cities.EnumerateArray(), c => c.GetProperty("city").GetString() == city && c.GetProperty("centers").GetInt32() == 1);
    }

    [Fact]
    public async Task Requires_the_platform_key_to_moderate()
    {
        var response = await _api.CreateClient().GetAsync("/api/platform/profiles");

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Lets_the_platform_list_pending_profiles()
    {
        var club = await NewClub("Club Pendiente");
        await Complete(club);
        await Submit(club);

        var client = _api.CreateClient();
        client.DefaultRequestHeaders.Add(PlatformKeyFilter.Header, ApiFactory.PlatformKey);
        var page = await client.GetFromJsonAsync<JsonElement>("/api/platform/profiles?status=pendingReview&pageSize=100");

        Assert.Contains(page.GetProperty("items").EnumerateArray(), item => item.GetProperty("slug").GetString() == club.Slug);
    }

    [Fact]
    public async Task Allows_only_administrators_to_edit_the_profile()
    {
        var club = await NewClub("Club Roles");
        var receptionist = _api.ClientFor(club.Id, "Receptionist");

        var response = await receptionist.GetAsync("/api/public-profile");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    private static IEnumerable<string?> Missing(JsonElement profile) =>
        profile.GetProperty("missing").EnumerateArray().Select(item => item.GetString());

    private static byte[] Png(int width, int height)
    {
        using var bitmap = new SKBitmap(width, height);
        bitmap.Erase(SKColors.SeaGreen);
        using var image = SKImage.FromBitmap(bitmap);
        return image.Encode(SKEncodedImageFormat.Png, 90).ToArray();
    }

    private static async Task<Guid> PhotoId(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();

    private static Task<HttpResponseMessage> Upload(Club club, byte[] bytes)
    {
        var content = new MultipartFormDataContent();
        var file = new ByteArrayContent(bytes);
        file.Headers.ContentType = new MediaTypeHeaderValue("image/png");
        content.Add(file, "file", "foto.png");
        return club.Client.PostAsync("/api/public-profile/photos", content);
    }

    private static object Request(string whatsapp = "3157761699", string[]? sports = null, bool isListed = true, string city = "Cali") => new
    {
        city,
        department = "Valle del Cauca",
        address = "Calle 5 # 10-20",
        latitude = 3.4516,
        longitude = -76.5320,
        description = "Canchas sintéticas con parqueadero y cafetería.",
        sports = sports ?? ["Fútbol"],
        whatsapp,
        isListed
    };

    private static async Task<JsonElement> Save(Club club, string whatsapp = "3157761699", string[]? sports = null, bool isListed = true)
    {
        var response = await club.Client.PutAsJsonAsync("/api/public-profile", Request(whatsapp, sports, isListed, club.City));
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    private static async Task Complete(Club club, string[]? sports = null)
    {
        await Save(club, sports: sports);
        await Upload(club, Png(800, 600));
    }

    private static async Task<Guid> Submit(Club club)
    {
        var response = await club.Client.PostAsync("/api/public-profile/submit", null);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var client = ClientWithPlatformKey(club.Api);
        var page = await client.GetFromJsonAsync<JsonElement>("/api/platform/profiles?pageSize=100");
        return page.GetProperty("items").EnumerateArray().Single(item => item.GetProperty("slug").GetString() == club.Slug).GetProperty("id").GetGuid();
    }

    private async Task<HttpResponseMessage> Platform(string action, Guid id, object? body = null)
    {
        var client = ClientWithPlatformKey(_api);
        var response = await client.PostAsJsonAsync($"/api/platform/profiles/{id}/{action}", body ?? new { });
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        return response;
    }

    private static HttpClient ClientWithPlatformKey(ApiFactory api)
    {
        var client = api.CreateClient();
        client.DefaultRequestHeaders.Add(PlatformKeyFilter.Header, ApiFactory.PlatformKey);
        return client;
    }

    private async Task<JsonElement> Centers(string city, string extra = "") =>
        await _api.CreateClient().GetFromJsonAsync<JsonElement>($"/api/public/centers?city={Uri.EscapeDataString(city)}&{extra}");

    private async Task<Club> NewClub(string name, string? city = null, int courtPrice = 10_000)
    {
        city ??= $"Ciudad {Guid.NewGuid():N}"[..14];
        var username = $"user.{Guid.NewGuid():N}"[..20];
        var client = _api.CreateClient();
        client.DefaultRequestHeaders.Add(AuthController.PlatformKeyHeader, ApiFactory.PlatformKey);
        var signup = await (await client.PostAsJsonAsync("/api/auth/signup", new SignupRequest(name, "Owner", username, Password)))
            .Content.ReadFromJsonAsync<SignupResponse>();
        var login = await (await client.PostAsJsonAsync("/api/auth/login", new LoginRequest(username, Password)))
            .Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", login!.AccessToken);
        client.DefaultRequestHeaders.Remove(AuthController.PlatformKeyHeader);
        await client.PutAsJsonAsync("/api/availability/schedule", new
        {
            maxDaysAhead = 30,
            week = new[] { "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday" }
                .Select(weekday => new { weekday, isActive = true, opensAt = "08:00", closesAt = "22:00" })
        });
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/courts") { Content = JsonContent.Create(new CourtRequest("Cancha 1", "Fútbol", courtPrice, null)) };
        request.Headers.Add(IdempotencyFilter.Header, Guid.NewGuid().ToString());
        await client.SendAsync(request);
        var profile = await client.GetFromJsonAsync<JsonElement>("/api/public-profile");
        return new Club(_api, signup!.BusinessId, client, profile.GetProperty("slug").GetString()!, city);
    }

    private sealed record Club(ApiFactory Api, Guid Id, HttpClient Client, string Slug, string City);
}
