using Microsoft.AspNetCore.Mvc;
using Sportta.Api.Contracts;
using Sportta.Api.Services;

namespace Sportta.Api.Controllers;

[ApiController]
[Route("api/customers")]
public class CustomersController(CustomerService customers) : ControllerBase
{
    [HttpGet]
    public Task<CustomerPageResponse> Page([FromQuery] CustomerQuery query, CancellationToken token) =>
        customers.PageAsync(query, token);
}
