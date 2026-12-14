using Microsoft.AspNetCore.Http;
using System.Net;
using System.Text;
using Microsoft.Extensions.Logging.Abstractions;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Images;

namespace Sportta.Api.Tests;

public class ImageKitStoreTests
{
    private static readonly ImageKitOptions Configured = new() { PrivateKey = "private_key", UrlEndpoint = "https://ik.imagekit.io/demo/" };

    [Fact]
    public async Task Uploads_with_basic_authentication_and_reads_the_file_id()
    {
        var handler = new StubHandler(HttpStatusCode.OK, """{"fileId":"abc123","filePath":"/folder/photo_x.png","url":"u"}""");
        var store = Store(handler);

        var file = await store.UploadAsync([1, 2, 3], "photo.png", "/biz/court", default);

        Assert.Equal(new UploadedFile("abc123", "/folder/photo_x.png"), file);
        Assert.Equal(ImageKitStore.UploadUrl, handler.Request!.RequestUri!.ToString());
        Assert.Equal("Basic " + Convert.ToBase64String(Encoding.UTF8.GetBytes("private_key:")), handler.Request.Headers.Authorization!.ToString());
        Assert.Contains("/biz/court", handler.Body);
        Assert.Contains("useUniqueFileName", handler.Body);
    }

    [Theory]
    [InlineData(HttpStatusCode.Unauthorized)]
    [InlineData(HttpStatusCode.InternalServerError)]
    public async Task Reports_an_unavailable_store_when_the_upload_is_rejected(HttpStatusCode status)
    {
        var store = Store(new StubHandler(status, "{}"));

        var error = await Assert.ThrowsAsync<DomainException>(() => store.UploadAsync([1], "p.png", "/f", default));

        Assert.Equal("IMAGE_STORE_UNAVAILABLE", error.Code);
    }

    [Fact]
    public async Task Reports_an_unavailable_store_for_an_unreadable_answer()
    {
        var store = Store(new StubHandler(HttpStatusCode.OK, "not json"));

        var error = await Assert.ThrowsAsync<DomainException>(() => store.UploadAsync([1], "p.png", "/f", default));

        Assert.Equal("IMAGE_STORE_UNAVAILABLE", error.Code);
    }

    [Fact]
    public async Task Reports_an_unavailable_store_when_the_network_fails()
    {
        var store = Store(new StubHandler(new HttpRequestException("offline")));

        var error = await Assert.ThrowsAsync<DomainException>(() => store.UploadAsync([1], "p.png", "/f", default));

        Assert.Equal("IMAGE_STORE_UNAVAILABLE", error.Code);
    }

    [Fact]
    public async Task Refuses_to_upload_without_credentials()
    {
        var store = Store(new StubHandler(HttpStatusCode.OK, "{}"), new ImageKitOptions());

        var error = await Assert.ThrowsAsync<DomainException>(() => store.UploadAsync([1], "p.png", "/f", default));

        Assert.Equal(StatusCodes.Status503ServiceUnavailable, error.Status);
    }

    [Fact]
    public async Task Deletes_a_file_by_its_id()
    {
        var handler = new StubHandler(HttpStatusCode.NoContent, "");

        await Store(handler).DeleteAsync("abc 123", default);

        Assert.Equal(HttpMethod.Delete, handler.Request!.Method);
        Assert.Equal(ImageKitStore.ApiUrl + "abc%20123", handler.Request.RequestUri!.AbsoluteUri);
    }

    [Fact]
    public async Task Treats_a_missing_remote_file_as_already_deleted()
    {
        await Store(new StubHandler(HttpStatusCode.NotFound, "{}")).DeleteAsync("gone", default);
    }

    [Fact]
    public async Task Fails_the_delete_so_the_job_retries_when_the_service_errors()
    {
        var store = Store(new StubHandler(HttpStatusCode.BadGateway, "{}"));

        await Assert.ThrowsAsync<HttpRequestException>(() => store.DeleteAsync("abc", default));
    }

    [Fact]
    public void Builds_a_resized_url_from_the_endpoint_and_path()
    {
        var url = Store(new StubHandler(HttpStatusCode.OK, "{}")).UrlFor("/folder/photo.png", 800);

        Assert.Equal("https://ik.imagekit.io/demo/folder/photo.png?tr=w-800,q-80,f-auto", url);
    }

    private static ImageKitStore Store(StubHandler handler, ImageKitOptions? options = null) =>
        new(new HttpClient(handler), options ?? Configured, NullLogger<ImageKitStore>.Instance);

    private sealed class StubHandler : HttpMessageHandler
    {
        private readonly Exception? _failure;
        private readonly HttpStatusCode _status;
        private readonly string _body;

        public StubHandler(HttpStatusCode status, string body)
        {
            _status = status;
            _body = body;
        }

        public StubHandler(Exception failure)
        {
            _failure = failure;
            _body = "";
        }

        public HttpRequestMessage? Request { get; private set; }

        public string Body { get; private set; } = "";

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Request = request;
            Body = request.Content is null ? "" : await request.Content.ReadAsStringAsync(cancellationToken);
            if (_failure is not null)
                throw _failure;
            return new HttpResponseMessage(_status) { Content = new StringContent(_body) };
        }
    }
}
