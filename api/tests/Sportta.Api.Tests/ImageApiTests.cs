using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Models;
using Sportta.Api.Services;

namespace Sportta.Api.Tests;

public class ImageApiTests : IClassFixture<ApiFactory>
{
    private const string Password = "a-long-test-password";
    private readonly ApiFactory _api;

    public ImageApiTests(ApiFactory api)
    {
        _api = api;
        _api.Images.IsDown = false;
    }

    [Fact]
    public async Task Uploads_a_photo_to_a_court()
    {
        var (_, staff, court) = await NewBusiness();

        var response = await Upload(staff, TestImages.Png(800, 600), "court", court);
        var image = await response.Content.ReadFromJsonAsync<ImageResponse>();

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(1, image!.Position);
        Assert.StartsWith("https://img.test/", image.Url800);
        Assert.EndsWith("?w=400", image.Url400);
        Assert.EndsWith("?w=1600", image.Url1600);
    }

    [Theory]
    [InlineData("png")]
    [InlineData("jpeg")]
    [InlineData("webp")]
    public async Task Accepts_the_three_formats(string format)
    {
        var (_, staff, court) = await NewBusiness();
        var bytes = format switch
        {
            "png" => TestImages.Png(100, 100),
            "jpeg" => TestImages.Jpeg(100, 100),
            _ => TestImages.WebpExtended(100, 100)
        };

        var response = await Upload(staff, bytes, "court", court);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task Uploads_a_photo_to_the_center()
    {
        var (_, staff, _) = await NewBusiness();

        var response = await Upload(staff, TestImages.Jpeg(1000, 700), "center", null);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task Numbers_photos_in_upload_order()
    {
        var (_, staff, court) = await NewBusiness();

        await Upload(staff, TestImages.Png(10, 10), "court", court);
        var second = await (await Upload(staff, TestImages.Png(10, 10), "court", court)).Content.ReadFromJsonAsync<ImageResponse>();

        Assert.Equal(2, second!.Position);
    }

    [Fact]
    public async Task Stores_each_business_in_its_own_folder()
    {
        var (created, staff, court) = await NewBusiness();

        var image = await (await Upload(staff, TestImages.Png(10, 10), "court", court)).Content.ReadFromJsonAsync<ImageResponse>();

        Assert.Contains($"/{created.BusinessId:N}/court/", image!.Url400);
    }

    [Fact]
    public async Task Rejects_a_file_that_is_not_an_image()
    {
        var (_, staff, court) = await NewBusiness();

        var response = await Upload(staff, "just text, not a picture"u8.ToArray(), "court", court);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("IMAGE_INVALID", await CodeOf(response));
    }

    [Fact]
    public async Task Rejects_an_empty_file()
    {
        var (_, staff, court) = await NewBusiness();

        var response = await Upload(staff, [], "court", court);

        Assert.Equal("IMAGE_INVALID", await CodeOf(response));
    }

    [Fact]
    public async Task Rejects_a_file_over_five_megabytes()
    {
        var (_, staff, court) = await NewBusiness();

        var response = await Upload(staff, TestImages.Oversized(6), "court", court);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("IMAGE_TOO_LARGE", await CodeOf(response));
    }

    [Fact]
    public async Task Rejects_an_image_with_more_than_four_thousand_pixels()
    {
        var (_, staff, court) = await NewBusiness();

        var response = await Upload(staff, TestImages.Png(4001, 100), "court", court);

        Assert.Equal("IMAGE_TOO_LARGE", await CodeOf(response));
    }

    [Fact]
    public async Task Rejects_a_missing_file_or_owner_type()
    {
        var (_, staff, _) = await NewBusiness();

        var response = await staff.PostAsync("/api/images", new MultipartFormDataContent { { new StringContent("court"), "ownerType" } });
        var unknown = await Upload(staff, TestImages.Png(10, 10), "castle", null);

        Assert.Equal("IMAGE_INVALID", await CodeOf(response));
        Assert.Equal("IMAGE_INVALID", await CodeOf(unknown));
    }

    [Fact]
    public async Task Allows_up_to_five_photos_per_court()
    {
        var (_, staff, court) = await NewBusiness();
        for (var index = 0; index < 5; index++)
            Assert.Equal(HttpStatusCode.Created, (await Upload(staff, TestImages.Png(10, 10), "court", court)).StatusCode);

        var sixth = await Upload(staff, TestImages.Png(10, 10), "court", court);

        Assert.Equal(HttpStatusCode.Conflict, sixth.StatusCode);
        Assert.Equal("IMAGE_LIMIT", await CodeOf(sixth));
    }

    [Fact]
    public async Task Allows_up_to_six_photos_for_the_center()
    {
        var (_, staff, _) = await NewBusiness();
        for (var index = 0; index < 6; index++)
            Assert.Equal(HttpStatusCode.Created, (await Upload(staff, TestImages.Png(10, 10), "center", null)).StatusCode);

        var seventh = await Upload(staff, TestImages.Png(10, 10), "center", null);

        Assert.Equal("IMAGE_LIMIT", await CodeOf(seventh));
    }

    [Fact]
    public async Task Counts_the_limit_per_court()
    {
        var (_, staff, court) = await NewBusiness();
        var other = await CreateCourt(staff, "Cancha 2");
        for (var index = 0; index < 5; index++)
            await Upload(staff, TestImages.Png(10, 10), "court", court);

        var response = await Upload(staff, TestImages.Png(10, 10), "court", other);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task Refuses_a_court_that_does_not_exist_or_belongs_to_another_business()
    {
        var (_, staff, _) = await NewBusiness();
        var (_, _, foreignCourt) = await NewBusiness();

        Assert.Equal(HttpStatusCode.NotFound, (await Upload(staff, TestImages.Png(10, 10), "court", Guid.NewGuid())).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Upload(staff, TestImages.Png(10, 10), "court", foreignCourt)).StatusCode);
    }

    [Fact]
    public async Task Refuses_a_court_photo_without_a_court_and_a_center_photo_with_one()
    {
        var (_, staff, court) = await NewBusiness();

        Assert.Equal(HttpStatusCode.NotFound, (await Upload(staff, TestImages.Png(10, 10), "court", null)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Upload(staff, TestImages.Png(10, 10), "center", court)).StatusCode);
    }

    [Fact]
    public async Task Does_not_save_anything_when_the_image_service_is_down()
    {
        var (created, staff, court) = await NewBusiness();
        _api.Images.IsDown = true;

        var response = await Upload(staff, TestImages.Png(10, 10), "court", court);

        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Equal("IMAGE_STORE_UNAVAILABLE", await CodeOf(response));
        Assert.Empty(await Rows(created.BusinessId));
    }

    [Fact]
    public async Task Forbids_a_receptionist_from_managing_photos()
    {
        var (created, _, court) = await NewBusiness();
        var receptionist = _api.ClientFor(created.BusinessId, "Receptionist");

        var response = await Upload(receptionist, TestImages.Png(10, 10), "court", court);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Rejects_anonymous_uploads()
    {
        var response = await Upload(_api.CreateClient(), TestImages.Png(10, 10), "center", null);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Deletes_a_photo_and_removes_the_remote_file_through_a_job()
    {
        var (created, staff, court) = await NewBusiness();
        var image = await (await Upload(staff, TestImages.Png(10, 10), "court", court)).Content.ReadFromJsonAsync<ImageResponse>();
        var fileId = (await Rows(created.BusinessId)).Single().FileId;

        var response = await staff.DeleteAsync($"/api/images/{image!.Id}");
        await RunDeleteJobs(created.BusinessId);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Empty(await Rows(created.BusinessId));
        Assert.Contains(fileId, _api.Images.Deleted);
    }

    [Fact]
    public async Task Answers_not_found_when_deleting_an_unknown_or_foreign_photo()
    {
        var (_, staff, _) = await NewBusiness();
        var (_, foreignStaff, foreignCourt) = await NewBusiness();
        var foreign = await (await Upload(foreignStaff, TestImages.Png(10, 10), "court", foreignCourt)).Content.ReadFromJsonAsync<ImageResponse>();

        Assert.Equal(HttpStatusCode.NotFound, (await staff.DeleteAsync($"/api/images/{Guid.NewGuid()}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await staff.DeleteAsync($"/api/images/{foreign!.Id}")).StatusCode);
    }

    [Fact]
    public async Task Reorders_the_photos_of_an_owner()
    {
        var (created, staff, court) = await NewBusiness();
        var first = await Created(await Upload(staff, TestImages.Png(10, 10), "court", court));
        var second = await Created(await Upload(staff, TestImages.Png(10, 10), "court", court));

        var response = await staff.PutAsJsonAsync("/api/images/order", new ImageOrderRequest(ImageOwner.Court, court, [second.Id, first.Id]));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal([second.Id, first.Id], (await Rows(created.BusinessId)).OrderBy(i => i.Position).Select(i => i.Id));
    }

    [Fact]
    public async Task Refuses_an_order_that_does_not_match_the_current_photos()
    {
        var (_, staff, court) = await NewBusiness();
        var first = await Created(await Upload(staff, TestImages.Png(10, 10), "court", court));
        await Upload(staff, TestImages.Png(10, 10), "court", court);

        var missing = await staff.PutAsJsonAsync("/api/images/order", new ImageOrderRequest(ImageOwner.Court, court, [first.Id]));
        var repeated = await staff.PutAsJsonAsync("/api/images/order", new ImageOrderRequest(ImageOwner.Court, court, [first.Id, first.Id]));
        var foreign = await staff.PutAsJsonAsync("/api/images/order", new ImageOrderRequest(ImageOwner.Court, court, [first.Id, Guid.NewGuid()]));

        Assert.Equal(HttpStatusCode.BadRequest, missing.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, repeated.StatusCode);
        Assert.Equal("INVALID_ORDER", await CodeOf(foreign));
    }

    [Fact]
    public async Task Keeps_numbering_after_a_deletion()
    {
        var (_, staff, court) = await NewBusiness();
        var first = await Created(await Upload(staff, TestImages.Png(10, 10), "court", court));
        await Upload(staff, TestImages.Png(10, 10), "court", court);
        await staff.DeleteAsync($"/api/images/{first.Id}");

        var third = await Created(await Upload(staff, TestImages.Png(10, 10), "court", court));

        Assert.Equal(3, third.Position);
    }

    private static string NewUsername() => $"user.{Guid.NewGuid():N}"[..20];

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

    private static Task<HttpResponseMessage> Upload(HttpClient client, byte[] bytes, string ownerType, Guid? ownerId)
    {
        var form = new MultipartFormDataContent
        {
            { new ByteArrayContent(bytes), "file", "photo.png" },
            { new StringContent(ownerType), "ownerType" }
        };
        if (ownerId is { } id)
            form.Add(new StringContent(id.ToString()), "ownerId");
        return client.PostAsync("/api/images", form);
    }

    private static async Task<ImageResponse> Created(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<ImageResponse>())!;

    private static async Task<string?> CodeOf(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>()).GetProperty("code").GetString();

    private async Task<List<StoredImage>> Rows(Guid businessId)
    {
        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        return await db.StoredImages.IgnoreQueryFilters().Where(i => i.BusinessId == businessId).ToListAsync();
    }

    private async Task RunDeleteJobs(Guid businessId)
    {
        using var scope = _api.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var runner = _api.Services.GetRequiredService<JobRunner>();
        var jobs = await db.BackgroundJobs
            .Where(j => j.BusinessId == businessId && j.Type == ImageService.DeleteJobType && j.Status == JobStatus.Pending)
            .ToListAsync();
        foreach (var job in jobs)
        {
            await runner.RunAsync(job, default);
            Assert.Equal(JobStatus.Succeeded, job.Status);
        }
    }
}
