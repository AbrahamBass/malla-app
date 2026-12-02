namespace Sportta.Api.Infrastructure.Tenancy;

public interface ITenantContext
{
    Guid? BusinessId { get; }
    void Use(Guid businessId);
}

public sealed class TenantContext(IHttpContextAccessor accessor) : ITenantContext
{
    private Guid? _assigned;

    public Guid? BusinessId => _assigned ?? ReadClaim();

    public void Use(Guid businessId) => _assigned = businessId;

    private Guid? ReadClaim() =>
        Guid.TryParse(accessor.HttpContext?.User.FindFirst(AppClaims.BusinessId)?.Value, out var id) ? id : null;
}
