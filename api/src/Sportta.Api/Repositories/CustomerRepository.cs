using Microsoft.EntityFrameworkCore;
using Sportta.Api.Contracts;
using Sportta.Api.Data;
using Sportta.Api.Models;

namespace Sportta.Api.Repositories;

public interface ICustomerRepository
{
    Task<CustomerPageResponse> PageAsync(CustomerQuery query, CancellationToken token);
}

public class CustomerRepository(AppDbContext db) : ICustomerRepository
{
    public async Task<CustomerPageResponse> PageAsync(CustomerQuery query, CancellationToken token)
    {
        var matching = Matching(query);
        var total = await matching.CountAsync(token);
        var items = await matching
            .OrderBy(c => c.FullName).ThenBy(c => c.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(c => new CustomerSummary(c.Id, c.FullName, c.Phone))
            .ToListAsync(token);
        return new CustomerPageResponse(items, total);
    }

    private IQueryable<Customer> Matching(CustomerQuery query)
    {
        var customers = db.Customers.AsNoTracking();
        if (string.IsNullOrWhiteSpace(query.Search))
            return customers;
        var search = TextNormalizer.Normalize(query.Search);
        return customers.Where(c => c.SearchText.Contains(search));
    }
}
