using Sportta.Api.Infrastructure.Images;

namespace Sportta.Api.Tests;

public class ImageProbeTests
{
    [Fact]
    public void Reads_a_png()
    {
        Assert.Equal(new ImageInfo(ImageFormat.Png, 640, 480), ImageProbe.Read(TestImages.Png(640, 480)));
    }

    [Fact]
    public void Reads_a_jpeg()
    {
        Assert.Equal(new ImageInfo(ImageFormat.Jpeg, 1200, 800), ImageProbe.Read(TestImages.Jpeg(1200, 800)));
    }

    [Fact]
    public void Reads_a_lossy_webp()
    {
        Assert.Equal(new ImageInfo(ImageFormat.WebP, 320, 200), ImageProbe.Read(TestImages.WebpLossy(320, 200)));
    }

    [Fact]
    public void Reads_a_lossless_webp()
    {
        Assert.Equal(new ImageInfo(ImageFormat.WebP, 321, 201), ImageProbe.Read(TestImages.WebpLossless(321, 201)));
    }

    [Fact]
    public void Reads_an_extended_webp()
    {
        Assert.Equal(new ImageInfo(ImageFormat.WebP, 3000, 2000), ImageProbe.Read(TestImages.WebpExtended(3000, 2000)));
    }

    [Theory]
    [InlineData(ImageFormat.Jpeg, ".jpg")]
    [InlineData(ImageFormat.Png, ".png")]
    [InlineData(ImageFormat.WebP, ".webp")]
    public void Names_the_extension_after_the_format(ImageFormat format, string extension)
    {
        Assert.Equal(extension, new ImageInfo(format, 1, 1).Extension);
    }

    [Fact]
    public void Rejects_text()
    {
        Assert.Null(ImageProbe.Read("hello, this is not an image at all"u8));
    }

    [Fact]
    public void Rejects_a_gif()
    {
        Assert.Null(ImageProbe.Read("GIF89a\u0001\0\u0001\0\0\0\0;;;;;;;;;;;;;;"u8.ToArray()));
    }

    [Fact]
    public void Rejects_empty_and_tiny_input()
    {
        Assert.Null(ImageProbe.Read([]));
        Assert.Null(ImageProbe.Read([0xFF, 0xD8]));
    }

    [Fact]
    public void Rejects_a_png_with_zero_size()
    {
        Assert.Null(ImageProbe.Read(TestImages.Png(0, 10)));
    }

    [Fact]
    public void Rejects_a_truncated_jpeg_without_a_frame()
    {
        Assert.Null(ImageProbe.Read(new byte[] { 0xFF, 0xD8, 0xFF, 0xE0, 0, 4, 0, 0, 0, 0, 0, 0 }));
    }

    [Fact]
    public void Rejects_a_riff_file_that_is_not_webp()
    {
        var wave = new List<byte>();
        wave.AddRange("RIFF"u8.ToArray());
        wave.AddRange(new byte[] { 40, 0, 0, 0 });
        wave.AddRange("WAVEfmt "u8.ToArray());
        wave.AddRange(new byte[24]);

        Assert.Null(ImageProbe.Read(wave.ToArray()));
    }
}
