namespace Sportta.Api.Infrastructure.Images;

public enum ImageFormat { Jpeg, Png, WebP }

public readonly record struct ImageInfo(ImageFormat Format, int Width, int Height)
{
    public string Extension => Format switch
    {
        ImageFormat.Jpeg => ".jpg",
        ImageFormat.Png => ".png",
        _ => ".webp"
    };
}

public static class ImageProbe
{
    private static readonly byte[] PngSignature = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

    public static ImageInfo? Read(ReadOnlySpan<byte> data)
    {
        if (data.Length > PngSignature.Length && data[..PngSignature.Length].SequenceEqual(PngSignature))
            return ReadPng(data);
        if (data.Length > 3 && data[0] == 0xFF && data[1] == 0xD8)
            return ReadJpeg(data);
        if (data.Length > 12 && data[..4].SequenceEqual("RIFF"u8) && data[8..12].SequenceEqual("WEBP"u8))
            return ReadWebP(data);
        return null;
    }

    private static ImageInfo? ReadPng(ReadOnlySpan<byte> data)
    {
        if (data.Length < 24 || !data[12..16].SequenceEqual("IHDR"u8))
            return null;
        return Valid(ImageFormat.Png, BigEndian32(data[16..]), BigEndian32(data[20..]));
    }

    private static ImageInfo? ReadJpeg(ReadOnlySpan<byte> data)
    {
        var position = 2;
        while (position + 9 < data.Length)
        {
            if (data[position] != 0xFF)
                return null;
            var marker = data[position + 1];
            if (marker == 0xFF)
            {
                position++;
                continue;
            }

            if (IsFrameMarker(marker))
                return Valid(ImageFormat.Jpeg, BigEndian16(data[(position + 7)..]), BigEndian16(data[(position + 5)..]));
            var length = BigEndian16(data[(position + 2)..]);
            if (length < 2)
                return null;
            position += 2 + length;
        }

        return null;
    }

    private static bool IsFrameMarker(byte marker) =>
        marker is >= 0xC0 and <= 0xCF and not 0xC4 and not 0xC8 and not 0xCC;

    private static ImageInfo? ReadWebP(ReadOnlySpan<byte> data)
    {
        if (data.Length < 30)
            return null;
        var chunk = data[12..16];
        if (chunk.SequenceEqual("VP8 "u8))
            return Valid(ImageFormat.WebP, LittleEndian16(data[26..]) & 0x3FFF, LittleEndian16(data[28..]) & 0x3FFF);
        if (chunk.SequenceEqual("VP8L"u8))
        {
            var bits = (uint)(data[21] | data[22] << 8 | data[23] << 16 | data[24] << 24);
            return Valid(ImageFormat.WebP, (int)(bits & 0x3FFF) + 1, (int)(bits >> 14 & 0x3FFF) + 1);
        }

        if (chunk.SequenceEqual("VP8X"u8))
            return Valid(ImageFormat.WebP, LittleEndian24(data[24..]) + 1, LittleEndian24(data[27..]) + 1);
        return null;
    }

    private static ImageInfo? Valid(ImageFormat format, int width, int height) =>
        width > 0 && height > 0 ? new ImageInfo(format, width, height) : null;

    private static int BigEndian16(ReadOnlySpan<byte> data) => data[0] << 8 | data[1];

    private static int BigEndian32(ReadOnlySpan<byte> data) => data[0] << 24 | data[1] << 16 | data[2] << 8 | data[3];

    private static int LittleEndian16(ReadOnlySpan<byte> data) => data[0] | data[1] << 8;

    private static int LittleEndian24(ReadOnlySpan<byte> data) => data[0] | data[1] << 8 | data[2] << 16;
}
