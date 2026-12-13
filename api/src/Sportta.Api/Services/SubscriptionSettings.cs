using Sportta.Api.Models;

namespace Sportta.Api.Services;

public class SubscriptionSettings(IConfiguration configuration)
{
    public int MonthlyPrice => configuration.GetValue("Subscription:MonthlyPrice", SubscriptionTerms.DefaultMonthlyPrice);
}
