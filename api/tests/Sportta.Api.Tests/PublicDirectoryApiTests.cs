using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Tests;

public class PublicDirectoryApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private readonly ApiFactory _api;

    public PublicDirectoryApiTests(ApiFactory api)
    {
        _api = api;
        _api.Clock.Reset();
    }

    [Fact]
    public async Task Lists_a_published_center_with_its_summary()
    {
        var city = NewCity();
        var center = await Publish(city, "Club Los Pinos", [("Cancha A", "Pádel", 60_000, 2), ("Cancha B", "Fútbol 5", 90_000, 1)]);

        var page = await Centers($"city={Slugs.Of(city)}");

        var item = Assert.Single(page.Items);
        Assert.Equal(1, page.Total);
        Assert.Equal("Club Los Pinos", item.Name);
        Assert.Equal(center.Slug, item.Slug);
        Assert.Equal(city, item.City);
        Assert.Equal(60_000, item.PriceFrom);
        Assert.Equal(2, item.CourtCount);
        Assert.Equal(["Fútbol 5", "Pádel"], item.Sports.Select(s => s.Label));
        Assert.Equal(["futbol-5", "padel"], item.Sports.Select(s => s.Key));
        Assert.StartsWith("https://img.test/", item.Cover!.Url400);
    }

    [Fact]
    public async Task Hides_centers_that_are_not_published()
    {
        var city = NewCity();
        var center = await Publish(city, "Club Oculto", [("Cancha", "Pádel", 50_000, 1)]);
        await center.Staff.PutAsJsonAsync("/api/public-profile", Profile(city, published: false));

        Assert.Empty((await Centers($"city={Slugs.Of(city)}")).Items);
    }

    [Fact]
    public async Task Hides_centers_hidden_by_the_platform_and_brings_them_back()
    {
        var city = NewCity();
        var center = await Publish(city, "Club Moderado", [("Cancha", "Pádel", 50_000, 1)]);
        using var owner = await _api.OwnerClientAsync();

        await owner.PostAsync($"/api/platform/businesses/{center.BusinessId}/hide-listing", null);
        var hidden = await Centers($"city={Slugs.Of(city)}");
        await owner.PostAsync($"/api/platform/businesses/{center.BusinessId}/show-listing", null);
        var shown = await Centers($"city={Slugs.Of(city)}");

        Assert.Empty(hidden.Items);
        Assert.Single(shown.Items);
    }

    [Fact]
    public async Task Hides_centers_whose_subscription_is_blocked()
    {
        var city = NewCity();
        await Publish(city, "Club Moroso", [("Cancha", "Pádel", 50_000, 1)]);

        _api.Clock.Advance(TimeSpan.FromDays(21));

        Assert.Empty((await Centers($"city={Slugs.Of(city)}")).Items);
    }

    [Fact]
    public async Task Hides_suspended_centers()
    {
        var city = NewCity();
        var center = await Publish(city, "Club Suspendido", [("Cancha", "Pádel", 50_000, 1)]);
        using var owner = await _api.OwnerClientAsync();

        await owner.PostAsync($"/api/platform/businesses/{center.BusinessId}/suspend", null);

        Assert.Empty((await Centers($"city={Slugs.Of(city)}")).Items);
    }

    [Fact]
    public async Task Drops_a_center_when_its_last_court_photo_is_deleted()
    {
        var city = NewCity();
        var center = await Publish(city, "Club Sin Foto", [("Cancha", "Pádel", 50_000, 1)]);
        var profile = await center.Staff.GetFromJsonAsync<PublicProfileResponse>("/api/public-profile");

        await center.Staff.DeleteAsync($"/api/images/{profile!.Courts.Single().Photos.Single().Id}");

        Assert.Empty((await Centers($"city={Slugs.Of(city)}")).Items);
    }

    [Fact]
    public async Task Leaves_out_courts_that_are_not_shown_or_have_no_photo()
    {
        var city = NewCity();
        var center = await Publish(city, "Club Selectivo", [("Cancha A", "Pádel", 70_000, 1), ("Cancha B", "Pádel", 40_000, 1)]);
        var profile = await center.Staff.GetFromJsonAsync<PublicProfileResponse>("/api/public-profile");
        var hidden = profile!.Courts.Single(c => c.Name == "Cancha B").CourtId;
        await center.Staff.PutAsJsonAsync($"/api/public-profile/courts/{hidden}", new CourtVisibilityRequest(false));

        var detail = await Detail(city, center.Slug);

        Assert.Equal(["Cancha A"], detail.Courts.Select(c => c.Name));
        Assert.Equal(70_000, (await Centers($"city={Slugs.Of(city)}")).Items.Single().PriceFrom);
    }

    [Fact]
    public async Task Shows_the_center_detail_with_contact_links_photos_and_hours()
    {
        var city = NewCity();
        var center = await Publish(city, "Club Detalle", [("Cancha A", "Pádel", 60_000, 2)], centerPhotos: 2);
        await SetSchedule(center.Staff);

        var detail = await Detail(city, center.Slug);

        Assert.Equal("Club Detalle", detail.Name);
        Assert.Equal("Calle 10 # 5-20", detail.Address);
        Assert.Contains("canchas", detail.Description);
        Assert.Equal("573001234567", detail.Whatsapp);
        Assert.Equal("https://wa.me/573001234567?text=Hola%2C%20quiero%20reservar%20en%20Club%20Detalle", detail.WhatsappUrl);
        Assert.StartsWith("https://www.google.com/maps/search/?api=1&query=", detail.MapsUrl);
        Assert.Contains("Calle%2010", detail.MapsUrl);
        Assert.Equal(2, detail.Photos.Count);
        Assert.Equal(2, detail.Courts.Single().Photos.Count);
        Assert.Equal(7, detail.Hours.Count);
        Assert.Equal(DayOfWeek.Monday, detail.Hours[0].Weekday);
        Assert.Equal(new TimeOnly(8, 0), detail.Hours[0].OpensAt);
    }

    [Fact]
    public async Task Answers_detail_requests_case_insensitively()
    {
        var city = NewCity();
        var center = await Publish(city, "Club Mayúsculas", [("Cancha", "Pádel", 50_000, 1)]);

        var response = await _api.CreateClient().GetAsync($"/api/public/centers/{Slugs.Of(city).ToUpperInvariant()}/{center.Slug.ToUpperInvariant()}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Answers_not_found_for_unknown_or_unpublished_centers()
    {
        var city = NewCity();
        var center = await Publish(city, "Club Borrador", [("Cancha", "Pádel", 50_000, 1)]);
        await center.Staff.PutAsJsonAsync("/api/public-profile", Profile(city, published: false));

        var unpublished = await _api.CreateClient().GetAsync($"/api/public/centers/{Slugs.Of(city)}/{center.Slug}");
        var unknown = await _api.CreateClient().GetAsync("/api/public/centers/nowhere/nothing");

        Assert.Equal(HttpStatusCode.NotFound, unpublished.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, unknown.StatusCode);
        Assert.False(unknown.Headers.CacheControl?.Public);
    }

    [Fact]
    public async Task Filters_by_sport()
    {
        var city = NewCity();
        await Publish(city, "Solo Pádel", [("Cancha", "Pádel", 50_000, 1)]);
        await Publish(city, "Solo Tenis", [("Cancha", "Tenis", 50_000, 1)]);

        var page = await Centers($"city={Slugs.Of(city)}&sport=tenis");

        Assert.Equal(["Solo Tenis"], page.Items.Select(i => i.Name));
    }

    [Theory]
    [InlineData("bogota", 1)]
    [InlineData("BOGOTÁ", 1)]
    [InlineData("pinos", 1)]
    [InlineData("pinos bogota", 1)]
    [InlineData("pinos medellin", 0)]
    [InlineData("padel", 1)]
    [InlineData("zzz", 0)]
    public async Task Searches_names_cities_addresses_and_sports_ignoring_accents(string text, int expected)
    {
        var city = $"Bogotá {Guid.NewGuid():N}"[..12];
        await Publish(city, "Club Los Pinos", [("Cancha", "Pádel", 50_000, 1)]);

        var page = await Centers($"city={Slugs.Of(city)}&q={Uri.EscapeDataString(text)}");

        Assert.Equal(expected, page.Total);
    }

    [Fact]
    public async Task Pages_the_results_ordered_by_name()
    {
        var city = NewCity();
        await Publish(city, "Charlie", [("C", "Pádel", 50_000, 1)]);
        await Publish(city, "alfa", [("C", "Pádel", 50_000, 1)]);
        await Publish(city, "Bravo", [("C", "Pádel", 50_000, 1)]);

        var first = await Centers($"city={Slugs.Of(city)}&pageSize=2&page=1");
        var second = await Centers($"city={Slugs.Of(city)}&pageSize=2&page=2");

        Assert.Equal(3, first.Total);
        Assert.Equal(["alfa", "Bravo"], first.Items.Select(i => i.Name));
        Assert.Equal(["Charlie"], second.Items.Select(i => i.Name));
    }

    [Theory]
    [InlineData("page=0")]
    [InlineData("pageSize=25")]
    [InlineData("pageSize=0")]
    public async Task Rejects_invalid_paging(string query)
    {
        var response = await _api.CreateClient().GetAsync($"/api/public/centers?{query}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Counts_cities_and_sports_in_the_filters()
    {
        var city = NewCity();
        await Publish(city, "Uno", [("C", "Pádel", 50_000, 1)]);
        await Publish(city, "Dos", [("C", "Pádel", 50_000, 1), ("D", "Tenis", 50_000, 1)]);

        var filters = await _api.CreateClient().GetFromJsonAsync<PublicFilters>("/api/public/filters");

        Assert.Equal(2, filters!.Cities.Single(c => c.CitySlug == Slugs.Of(city)).Centers);
        Assert.True(filters.Sports.Single(s => s.Key == "padel").Centers >= 2);
        Assert.Contains(filters.Sports, s => s.Key == "tenis");
    }

    [Fact]
    public async Task Lists_the_slugs_for_the_sitemap()
    {
        var city = NewCity();
        var center = await Publish(city, "Para Sitemap", [("C", "Pádel", 50_000, 1)]);

        var slugs = await _api.CreateClient().GetFromJsonAsync<List<PublicSlug>>("/api/public/slugs");

        Assert.Contains(slugs!, s => s.CitySlug == Slugs.Of(city) && s.Slug == center.Slug);
    }

    [Fact]
    public async Task Marks_the_answers_as_cacheable()
    {
        var city = NewCity();
        var center = await Publish(city, "Cacheable", [("C", "Pádel", 50_000, 1)]);

        foreach (var path in new[] { "/api/public/centers", "/api/public/filters", "/api/public/slugs", $"/api/public/centers/{Slugs.Of(city)}/{center.Slug}" })
        {
            var response = await _api.CreateClient().GetAsync(path);
            Assert.Equal("public, max-age=60, stale-while-revalidate=300", response.Headers.CacheControl!.ToString());
        }
    }

    [Fact]
    public async Task Does_not_leak_private_data()
    {
        var city = NewCity();
        var center = await Publish(city, "Privado", [("C", "Pádel", 50_000, 1)]);

        var list = await _api.CreateClient().GetStringAsync($"/api/public/centers?city={Slugs.Of(city)}");
        var detail = await _api.CreateClient().GetStringAsync($"/api/public/centers/{Slugs.Of(city)}/{center.Slug}");

        foreach (var text in new[] { list, detail })
        {
            Assert.DoesNotContain(center.BusinessId.ToString(), text, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain("spk_", text);
            Assert.DoesNotContain("businessId", text, StringComparison.OrdinalIgnoreCase);
        }
    }

    [Fact]
    public void Picks_the_most_used_label_and_falls_back_to_a_court_photo_for_the_cover()
    {
        var profile = new PublicProfile { Slug = "x", City = "Cali", CitySlug = "cali", IsPublished = true, BusinessId = Guid.NewGuid() };
        var subscription = Subscription.StartTrial(profile.BusinessId, DateTimeOffset.UtcNow, 1000);
        var courtA = new Court { Name = "A", Category = "Pádel", PricePerHour = 10, BusinessId = profile.BusinessId };
        var courtB = new Court { Name = "B", Category = "padel", PricePerHour = 20, BusinessId = profile.BusinessId };
        var courtC = new Court { Name = "C", Category = "Pádel", PricePerHour = 30, BusinessId = profile.BusinessId };
        var images = new[] { courtA, courtB, courtC }.Select(c => new StoredImage
        {
            Owner = ImageOwner.Court, OwnerId = c.Id, Position = 1, FileId = "f", FilePath = $"/{c.Name}.png", BusinessId = profile.BusinessId
        }).ToList();
        var source = new DirectorySource(
            [profile], new Dictionary<Guid, string> { [profile.BusinessId] = "Club" },
            new Dictionary<Guid, Subscription> { [profile.BusinessId] = subscription }, [courtA, courtB, courtC], images, []);

        var entry = Assert.Single(Sportta.Api.Services.PublicDirectory.Build(source, DateTimeOffset.UtcNow, i => new PublicPhoto($"u400{i.FilePath}", $"u800{i.FilePath}", $"u1600{i.FilePath}")));

        Assert.Equal("Pádel", Assert.Single(entry.Sports).Label);
        Assert.Equal("u400/A.png", entry.Cover!.Url400);
        Assert.Equal(10, entry.PriceFrom);
    }

    private static string NewUsername() => $"user.{Guid.NewGuid():N}"[..20];

    private static string NewCity() => $"Ciudad {Guid.NewGuid():N}"[..16];

    private static PublicProfileRequest Profile(string city, bool published) =>
        new(city, "Calle 10 # 5-20", "Cuatro canchas de pádel con luz LED y parqueadero.", "573001234567", published);

    private async Task<PublicCenterPage> Centers(string query) =>
        (await _api.CreateClient().GetFromJsonAsync<PublicCenterPage>($"/api/public/centers?{query}"))!;

    private static readonly JsonSerializerOptions Json = CreateJson();

    private static JsonSerializerOptions CreateJson()
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        Sportta.Api.Infrastructure.Json.JsonSetup.Configure(options);
        return options;
    }

    private async Task<PublicCenterDetail> Detail(string city, string slug) =>
        (await _api.CreateClient().GetFromJsonAsync<PublicCenterDetail>($"/api/public/centers/{Slugs.Of(city)}/{slug}", Json))!;

    private record Center(Guid BusinessId, HttpClient Staff, string Slug);

    private async Task<Center> Publish(string city, string name, (string Name, string Category, int Price, int Photos)[] courts, int centerPhotos = 0)
    {
        var username = NewUsername();
        var created = await _api.CreateBusinessAsync(username, Password, name);
        var staff = await _api.SignedInAsync(username, Password);
        foreach (var court in courts)
        {
            var id = await CreateCourt(staff, court);
            for (var index = 0; index < court.Photos; index++)
                await Upload(staff, "court", id);
        }

        for (var index = 0; index < centerPhotos; index++)
            await Upload(staff, "center", null);
        var response = await staff.PutAsJsonAsync("/api/public-profile", Profile(city, published: true));
        response.EnsureSuccessStatusCode();
        var profile = await response.Content.ReadFromJsonAsync<PublicProfileResponse>();
        return new Center(created.BusinessId, staff, profile!.Slug);
    }

    private static async Task<Guid> CreateCourt(HttpClient staff, (string Name, string Category, int Price, int Photos) court)
    {
        var message = new HttpRequestMessage(HttpMethod.Post, "/api/courts") { Content = JsonContent.Create(new CourtRequest(court.Name, court.Category, court.Price, null)) };
        message.Headers.Add(IdempotencyFilter.Header, Guid.NewGuid().ToString());
        var response = await staff.SendAsync(message);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<CourtResponse>())!.Id;
    }

    private static async Task Upload(HttpClient staff, string owner, Guid? ownerId)
    {
        var form = new MultipartFormDataContent
        {
            { new ByteArrayContent(TestImages.Png(100, 100)), "file", "photo.png" },
            { new StringContent(owner), "ownerType" }
        };
        if (ownerId is { } id)
            form.Add(new StringContent(id.ToString()), "ownerId");
        (await staff.PostAsync("/api/images", form)).EnsureSuccessStatusCode();
    }

    private static async Task SetSchedule(HttpClient staff)
    {
        var response = await staff.PutAsJsonAsync("/api/availability/schedule", new
        {
            maxDaysAhead = 30,
            week = new[] { "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday" }
                .Select(weekday => new { weekday, isActive = true, opensAt = "08:00", closesAt = "22:00" })
        });
        response.EnsureSuccessStatusCode();
    }
}

public class PublicRateLimitApiTests : IClassFixture<PublicRateLimitApiTests.LimitedFactory>
{
    private readonly LimitedFactory _api;

    public PublicRateLimitApiTests(LimitedFactory api) => _api = api;

    [Fact]
    public async Task Answers_429_after_too_many_requests_from_the_same_address()
    {
        var client = _api.CreateClient();
        var statuses = new List<HttpStatusCode>();
        for (var index = 0; index < 5; index++)
            statuses.Add((await client.GetAsync("/api/public/filters")).StatusCode);

        Assert.Equal([HttpStatusCode.OK, HttpStatusCode.OK, HttpStatusCode.OK, HttpStatusCode.TooManyRequests, HttpStatusCode.TooManyRequests], statuses);
    }

    public class LimitedFactory : ApiFactory
    {
        protected override void ConfigureWebHost(Microsoft.AspNetCore.Hosting.IWebHostBuilder builder)
        {
            base.ConfigureWebHost(builder);
            builder.UseSetting("Public:RequestsPerMinute", "3");
        }
    }
}
