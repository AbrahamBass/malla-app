using System.ComponentModel.DataAnnotations;

namespace Sportta.Api.Contracts;

public record CustomerQuery(
    [StringLength(80)] string? Search,
    [Range(1, 100_000)] int Page = 1,
    [Range(1, 50)] int PageSize = 8);

public record CustomerSummary(Guid Id, string FullName, string Phone);

public record CustomerPageResponse(IReadOnlyList<CustomerSummary> Items, int Total);
