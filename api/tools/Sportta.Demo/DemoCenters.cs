using System.Net.Http.Headers;
using System.Net.Http.Json;
using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Infrastructure.Images;

namespace Sportta.Demo;

public class DemoImageStore : IImageStore
{
    public Task<UploadedFile> UploadAsync(byte[] content, string fileName, string folder, CancellationToken token) =>
        Task.FromResult(new UploadedFile($"demo-{Guid.NewGuid():N}", $"/{Guid.NewGuid():N}.jpg"));

    public Task DeleteAsync(string fileId, CancellationToken token) => Task.CompletedTask;

    public string UrlFor(string filePath, int width) =>
        $"https://picsum.photos/seed/{Path.GetFileNameWithoutExtension(filePath)}/{width}/{width * 3 / 4}";
}

public static class DemoCenters
{
    private const string Password = "Demo-Local-2026";

    private record Center(string Name, string Username, string City, string Address, string Description, string Whatsapp, Court[] Courts);

    private record Court(string Name, string Category, int Price, int Photos);

    private static readonly Center[] All =
    [
        new("Club Los Pinos", "pinos", "Bogotá", "Calle 127 # 15-30, Usaquén",
            "Cuatro canchas de pádel cubiertas con luz LED, parqueadero propio y cafetería. Clases para todos los niveles.",
            "573001112233", [new("Cancha 1", "Pádel", 80_000, 3), new("Cancha 2", "Pádel", 80_000, 2), new("Cancha 3", "Pádel", 90_000, 2)]),
        new("Arena Fútbol 5", "arena", "Bogotá", "Carrera 30 # 45-10, Teusaquillo",
            "Canchas sintéticas de fútbol 5 con camerinos, duchas y torneos entre semana. Reserva por WhatsApp en segundos.",
            "573002223344", [new("Cancha Norte", "Fútbol 5", 120_000, 2), new("Cancha Sur", "Fútbol 5", 120_000, 2)]),
        new("Pádel Point", "padelpoint", "Medellín", "Avenida El Poblado # 10-55",
            "El centro de pádel de El Poblado: seis canchas panorámicas, tienda de accesorios y alquiler de palas.",
            "573003334455", [new("Panorámica 1", "Pádel", 95_000, 3), new("Panorámica 2", "Pádel", 95_000, 2)]),
        new("Complejo El Gol", "elgol", "Medellín", "Calle 33 # 74-20, Laureles",
            "Fútbol 5 y fútbol 7 con grama sintética de última generación y servicio de arbitraje.",
            "573004445566", [new("Gol 5", "Fútbol 5", 110_000, 2), new("Gol 7", "Fútbol 7", 160_000, 2)]),
        new("Tenis Club La Sabana", "sabana", "Cali", "Carrera 100 # 14-60, Pance",
            "Canchas de arcilla y dura, escuela de tenis para niños y adultos, y zona de descanso con piscina.",
            "573005556677", [new("Arcilla 1", "Tenis", 70_000, 2), new("Dura 1", "Tenis", 60_000, 1)]),
        new("Pádel y Más Cali", "padelcali", "Cali", "Avenida 6N # 28-40",
            "Pádel y tenis en el norte de Cali, con clases grupales, ligas mensuales y estacionamiento gratis.",
            "573006667788", [new("Cancha Azul", "Pádel", 75_000, 2), new("Cancha Roja", "Pádel", 75_000, 2), new("Tenis 1", "Tenis", 65_000, 1)]),
    ];

    public static async Task SeedAsync(Func<string, string, Task<HttpClient>> signIn, HttpClient owner)
    {
        foreach (var center in All)
            await PublishAsync(signIn, owner, center);
    }

    private static async Task PublishAsync(Func<string, string, Task<HttpClient>> signIn, HttpClient owner, Center center)
    {
        var response = await owner.PostAsJsonAsync("/api/platform/businesses", new CreateBusinessRequest(center.Name, "Administrador", center.Username));
        response.EnsureSuccessStatusCode();
        var created = (await response.Content.ReadFromJsonAsync<CreateBusinessResponse>())!;
        using var staff = await signIn(center.Username, created.TemporaryPassword);
        (await staff.PostAsJsonAsync("/api/auth/password", new ChangePasswordRequest(created.TemporaryPassword, Password))).EnsureSuccessStatusCode();
        foreach (var court in center.Courts)
        {
            var id = await CreateCourtAsync(staff, court);
            for (var index = 0; index < court.Photos; index++)
                await UploadAsync(staff, "court", id);
        }

        for (var index = 0; index < 3; index++)
            await UploadAsync(staff, "center", null);
        (await staff.PutAsJsonAsync("/api/availability/schedule", new
        {
            maxDaysAhead = 30,
            week = new[] { "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday" }
                .Select(weekday => new { weekday, isActive = true, opensAt = "07:00", closesAt = weekday == "sunday" ? "18:00" : "22:00" })
        })).EnsureSuccessStatusCode();
        var profile = new PublicProfileRequest(center.City, center.Address, center.Description, center.Whatsapp, true);
        (await staff.PutAsJsonAsync("/api/public-profile", profile)).EnsureSuccessStatusCode();
    }

    private static async Task<Guid> CreateCourtAsync(HttpClient staff, Court court)
    {
        using var message = new HttpRequestMessage(HttpMethod.Post, "/api/courts")
        {
            Content = JsonContent.Create(new CourtRequest(court.Name, court.Category, court.Price, null))
        };
        message.Headers.Add(IdempotencyFilter.Header, Guid.NewGuid().ToString());
        var response = await staff.SendAsync(message);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<CourtResponse>())!.Id;
    }

    private static async Task UploadAsync(HttpClient staff, string owner, Guid? ownerId)
    {
        var png = new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 3, 0x20, 0, 0, 2, 0x58, 8, 6, 0, 0, 0, 0, 0, 0, 0 };
        var form = new MultipartFormDataContent
        {
            { new ByteArrayContent(png), "file", "photo.png" },
            { new StringContent(owner), "ownerType" }
        };
        if (ownerId is { } id)
            form.Add(new StringContent(id.ToString()), "ownerId");
        (await staff.PostAsync("/api/images", form)).EnsureSuccessStatusCode();
    }
}
