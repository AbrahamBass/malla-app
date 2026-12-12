using Sportta.Api.Contracts;
using Sportta.Api.Repositories;

namespace Sportta.Api.Services;

public class CustomerService(ICustomerRepository customers)
{
    public Task<CustomerPageResponse> PageAsync(CustomerQuery query, CancellationToken token) =>
        customers.PageAsync(query, token);
}
