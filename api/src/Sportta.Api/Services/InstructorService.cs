using Sportta.Api.Contracts;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Models;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class InstructorService(
    IClassRepository classes,
    ICourtRepository courts,
    ImageService images,
    IImageRepository imageRepository)
{
    public async Task<List<InstructorResponse>> ListAsync(CancellationToken token)
    {
        var all = await classes.InstructorsAsync(false, token);
        var windows = await classes.AllWindowsAsync(token);
        var offers = await classes.AllOffersAsync(token);
        var photos = await classes.InstructorPhotosAsync(token);
        var categories = await ActiveCategoriesAsync(token);
        var result = new List<InstructorResponse>();
        foreach (var instructor in all)
            result.Add(Describe(
                instructor,
                windows.Where(w => w.InstructorId == instructor.Id).ToList(),
                await classes.DaysOffAsync(instructor.Id, token),
                offers.Where(o => o.InstructorId == instructor.Id).ToList(),
                photos.FirstOrDefault(p => p.OwnerId == instructor.Id),
                categories));
        return result;
    }

    public async Task<InstructorResponse> GetAsync(Guid id, CancellationToken token)
    {
        var instructor = await FindAsync(id, token);
        return await DescribeAsync(instructor, token);
    }

    public async Task<InstructorResponse> CreateAsync(InstructorRequest request, CancellationToken token)
    {
        var instructor = new Instructor { Name = request.Name.Trim(), Bio = request.Bio.Trim(), Category = request.Category.Trim(), IsActive = false };
        classes.Add(instructor);
        await classes.SaveAsync(token);
        return await DescribeAsync(instructor, token);
    }

    public async Task<InstructorResponse> UpdateAsync(Guid id, InstructorRequest request, CancellationToken token)
    {
        var instructor = await FindAsync(id, token);
        instructor.Name = request.Name.Trim();
        instructor.Bio = request.Bio.Trim();
        instructor.Category = request.Category.Trim();
        if (request.IsActive)
            await EnsureReadyAsync(instructor, token);
        instructor.IsActive = request.IsActive;
        await classes.SaveAsync(token);
        return await DescribeAsync(instructor, token);
    }

    public async Task<InstructorResponse> SetScheduleAsync(Guid id, InstructorScheduleRequest request, CancellationToken token)
    {
        var instructor = await FindAsync(id, token);
        ValidateWindows(request.Windows);
        foreach (var window in await classes.WindowsAsync(id, token))
            classes.Remove(window);
        foreach (var window in request.Windows)
            classes.Add(new InstructorAvailability { InstructorId = id, Weekday = window.Weekday, StartHour = window.StartHour, EndHour = window.EndHour });
        foreach (var dayOff in await classes.DaysOffAsync(id, token))
            classes.Remove(dayOff);
        foreach (var date in request.DaysOff.Distinct())
            classes.Add(new InstructorDayOff { InstructorId = id, Date = date });
        if (instructor.IsActive && request.Windows.Count == 0)
            throw Incomplete(["Define el horario semanal del profe."]);
        await classes.SaveAsync(token);
        return await DescribeAsync(instructor, token);
    }

    public async Task<InstructorResponse> SetOffersAsync(Guid id, InstructorOffersRequest request, CancellationToken token)
    {
        var instructor = await FindAsync(id, token);
        var existing = await classes.OffersAsync(id, false, token);
        foreach (var item in request.Offers)
        {
            if (!ClassRules.IsValidCapacity(item.Kind, item.Capacity))
                throw new DomainException("INVALID_CAPACITY", item.Kind == ClassKind.Individual
                    ? "Una clase individual tiene 1 cupo."
                    : $"Una clase grupal tiene entre {ClassRules.MinGroupCapacity} y {ClassRules.MaxGroupCapacity} cupos.");
        }

        var kept = new HashSet<Guid>();
        foreach (var item in request.Offers)
        {
            var offer = item.Id is { } offerId
                ? existing.FirstOrDefault(o => o.Id == offerId) ?? throw DomainException.NotFound("OFFER_NOT_FOUND", "La clase no existe.")
                : null;
            if (offer is null)
            {
                offer = new ClassOffer { InstructorId = id };
                classes.Add(offer);
            }

            offer.Kind = item.Kind;
            offer.Price = item.Price;
            offer.Capacity = item.Capacity;
            offer.IsActive = item.IsActive;
            kept.Add(offer.Id);
        }

        foreach (var offer in existing.Where(o => !kept.Contains(o.Id)))
            offer.IsActive = false;
        if (instructor.IsActive && !request.Offers.Any(o => o.IsActive))
            throw Incomplete(["Agrega al menos una clase con precio."]);
        await classes.SaveAsync(token);
        return await DescribeAsync(instructor, token);
    }

    public async Task DeactivateAsync(Guid id, CancellationToken token)
    {
        var instructor = await FindAsync(id, token);
        instructor.IsActive = false;
        await classes.SaveAsync(token);
    }

    public async Task<IReadOnlyList<string>> MissingAsync(Instructor instructor, CancellationToken token)
    {
        var photo = (await classes.InstructorPhotosAsync(token)).Any(p => p.OwnerId == instructor.Id);
        return Missing(
            instructor,
            await classes.WindowsAsync(instructor.Id, token),
            await classes.OffersAsync(instructor.Id, true, token),
            photo,
            await ActiveCategoriesAsync(token));
    }

    private async Task EnsureReadyAsync(Instructor instructor, CancellationToken token)
    {
        var missing = await MissingAsync(instructor, token);
        if (missing.Count > 0)
            throw Incomplete(missing);
    }

    private async Task<Instructor> FindAsync(Guid id, CancellationToken token) =>
        await classes.FindInstructorAsync(id, token) ?? throw DomainException.NotFound("INSTRUCTOR_NOT_FOUND", "El profe no existe.");

    private async Task<HashSet<string>> ActiveCategoriesAsync(CancellationToken token) =>
        (await courts.ListActiveAsync(token)).Select(c => TextNormalizer.Normalize(c.Category)).ToHashSet();

    private async Task<InstructorResponse> DescribeAsync(Instructor instructor, CancellationToken token)
    {
        var photo = (await classes.InstructorPhotosAsync(token)).FirstOrDefault(p => p.OwnerId == instructor.Id);
        return Describe(
            instructor,
            await classes.WindowsAsync(instructor.Id, token),
            await classes.DaysOffAsync(instructor.Id, token),
            await classes.OffersAsync(instructor.Id, false, token),
            photo,
            await ActiveCategoriesAsync(token));
    }

    private InstructorResponse Describe(
        Instructor instructor,
        IReadOnlyList<InstructorAvailability> windows,
        IReadOnlyList<InstructorDayOff> daysOff,
        IReadOnlyList<ClassOffer> offers,
        StoredImage? photo,
        HashSet<string> categories) =>
        new(
            instructor.Id,
            instructor.Name,
            instructor.Bio,
            instructor.Category,
            instructor.IsActive,
            photo is null ? null : images.Describe(photo),
            [.. windows.OrderBy(w => Weeks.Position(w.Weekday)).ThenBy(w => w.StartHour).Select(w => new AvailabilityWindowRequest(w.Weekday, w.StartHour, w.EndHour))],
            [.. daysOff.Select(d => d.Date).OrderBy(d => d)],
            [.. offers.OrderBy(o => o.Kind).ThenBy(o => o.Price).Select(o => new OfferResponse(o.Id, o.Kind, o.Price, o.Capacity, o.IsActive))],
            Missing(instructor, windows, offers.Where(o => o.IsActive).ToList(), photo is not null, categories));

    private static IReadOnlyList<string> Missing(
        Instructor instructor, IReadOnlyList<InstructorAvailability> windows, IReadOnlyList<ClassOffer> activeOffers, bool hasPhoto, HashSet<string> categories)
    {
        var missing = new List<string>();
        if (!hasPhoto)
            missing.Add("Sube la foto del profe.");
        if (activeOffers.Count == 0)
            missing.Add("Agrega al menos una clase con precio.");
        if (windows.Count == 0)
            missing.Add("Define el horario semanal del profe.");
        if (!categories.Contains(TextNormalizer.Normalize(instructor.Category)))
            missing.Add($"No hay canchas activas de {instructor.Category}.");
        return missing;
    }

    private static void ValidateWindows(IReadOnlyList<AvailabilityWindowRequest> windows)
    {
        if (windows.Any(w => w.StartHour >= w.EndHour))
            throw new DomainException("INVALID_RANGE", "La hora final debe ser mayor a la inicial.");
        foreach (var day in windows.GroupBy(w => w.Weekday))
        {
            var ordered = day.OrderBy(w => w.StartHour).ToList();
            for (var index = 1; index < ordered.Count; index++)
                if (ordered[index].StartHour < ordered[index - 1].EndHour)
                    throw new DomainException("OVERLAPPING_WINDOWS", "Los horarios de un mismo día no pueden cruzarse.");
        }
    }

    private static DomainException Incomplete(IReadOnlyList<string> missing) =>
        new("INSTRUCTOR_INCOMPLETE", "Faltan datos para activar al profe.", StatusCodes.Status409Conflict)
        {
            Extensions = new Dictionary<string, object?> { ["missing"] = missing }
        };
}
