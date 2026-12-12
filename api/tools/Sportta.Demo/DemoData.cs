using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Demo;

public static class DemoData
{
    public static void Fill(AppDbContext db)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(-5));
        var policy = new PaymentPolicy { Name = "Anticipo", AdvancePercentage = 50 };
        Court[] courts =
        [
            new() { Name = "Cancha 1", Category = "Fútbol", PricePerHour = 80000, PaymentPolicyId = policy.Id },
            new() { Name = "Pádel A", Category = "Pádel", PricePerHour = 60000 },
            new() { Name = "Tenis", Category = "Tenis", PricePerHour = 50000 }
        ];
        string[] names = ["Carlos Ruiz", "Laura Gómez", "Andrés Rojas", "María Díaz"];
        var customers = names.Select((name, index) => new Customer { FullName = name, Phone = $"300000000{index}" }).ToArray();
        db.Add(policy);
        db.AddRange(courts);
        db.AddRange(customers);
        db.AddRange(Bookings(today, courts, customers));
        db.AddRange(Movements(today));
        db.Add(new Rate { Weekday = DayOfWeek.Friday, StartsAt = new(18, 0), EndsAt = new(22, 0), PricePerHour = 100000 });
        db.Add(new AvailabilityException { Date = today.AddDays(6) });
        db.Add(PublishedProfile());
    }

    private static PublicProfile PublishedProfile() => new()
    {
        Slug = "club-demo",
        City = "Cali",
        CitySlug = "cali",
        Department = "Valle del Cauca",
        Address = "Calle 5 # 38-10",
        Latitude = 3.4372,
        Longitude = -76.5225,
        Description = "Canchas de fútbol, pádel y tenis con parqueadero y cafetería.",
        Sports = "Fútbol|Pádel|Tenis",
        SportKeys = "|futbol|padel|tenis|",
        SearchText = "club demo cali valle del cauca calle 5 futbol padel tenis",
        Whatsapp = "573001234567",
        IsListed = true,
        Status = ListingStatus.Published,
        PublishedAt = DateTimeOffset.UtcNow
    };

    private static IEnumerable<Booking> Bookings(DateOnly today, Court[] courts, Customer[] customers)
    {
        (int Day, int Court, int Hour, BookingStatus Status)[] plan =
        [
            (-2, 0, 18, BookingStatus.Completed), (-1, 1, 19, BookingStatus.NoShow), (-1, 0, 20, BookingStatus.Completed),
            (0, 0, 8, BookingStatus.Confirmed), (0, 1, 9, BookingStatus.Confirmed), (0, 2, 18, BookingStatus.Pending),
            (0, 0, 19, BookingStatus.Confirmed), (1, 0, 10, BookingStatus.Confirmed), (1, 1, 10, BookingStatus.Pending),
            (2, 2, 16, BookingStatus.Cancelled), (3, 0, 17, BookingStatus.Confirmed)
        ];
        return plan.Select((item, index) => new Booking
        {
            CourtId = courts[item.Court].Id,
            CustomerId = customers[index % customers.Length].Id,
            Date = today.AddDays(item.Day),
            StartHour = item.Hour,
            EndHour = item.Hour + 1 + index % 2,
            Status = item.Status,
            TotalPrice = courts[item.Court].PricePerHour * (1 + index % 2)
        });
    }

    private static IEnumerable<CashMovement> Movements(DateOnly today) =>
        Enumerable.Range(0, 20).Select(index => new CashMovement
        {
            Date = today.AddDays(-index),
            Concept = index % 2 == 0 ? "Venta de bebidas" : "Compra de insumos",
            Type = index % 2 == 0 ? MovementType.Income : MovementType.Expense,
            Category = index % 2 == 0 ? MovementCategory.Sales : MovementCategory.Supplies,
            Method = index % 3 == 0 ? PaymentMethod.Transfer : PaymentMethod.Cash,
            Amount = 15000 + index * 2500
        });
}
