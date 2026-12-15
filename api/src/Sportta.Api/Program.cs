using Microsoft.AspNetCore.Http.Timeouts;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Sportta.Api.Data;
using Sportta.Api.Infrastructure.Auth;
using Sportta.Api.Infrastructure.Errors;
using Sportta.Api.Infrastructure.Idempotency;
using Sportta.Api.Infrastructure.Jobs;
using Sportta.Api.Infrastructure.Json;
using Sportta.Api.Infrastructure.Logging;
using Sportta.Api.Infrastructure.Notifications;
using Sportta.Api.Infrastructure.Payments;
using Sportta.Api.Infrastructure.Tenancy;
using Sportta.Api.Repositories;
using Sportta.Api.Infrastructure;
using Sportta.Api.Infrastructure.Images;
using Sportta.Api.Infrastructure.Subscriptions;
using Sportta.Api.Services;

var builder = WebApplication.CreateBuilder(args);
builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: false);
var services = builder.Services;
var configuration = builder.Configuration;

services.AddControllers().AddJsonOptions(options => JsonSetup.Configure(options.JsonSerializerOptions));
services.AddHttpContextAccessor();
services.AddSingleton(TimeProvider.System);
services.AddScoped<ITenantContext, TenantContext>();
services.AddDatabase();
services.AddAppAuth();
services.AddScoped<IAccountRepository, AccountRepository>();
services.AddScoped<AuthService>();
services.AddScoped<ISubscriptionRepository, SubscriptionRepository>();
services.AddSingleton<SubscriptionSettings>();
services.AddScoped<IPlatformRepository, PlatformRepository>();
services.AddScoped<PlatformService>();
services.AddSingleton<PlatformPayments>();
services.AddImages();
services.AddScoped<IImageRepository, ImageRepository>();
services.AddScoped<ImageService>();
services.AddScoped<IPublicProfileRepository, PublicProfileRepository>();
services.AddScoped<IClassRepository, ClassRepository>();
services.AddScoped<ClassService>();
services.AddScoped<InstructorService>();
services.AddScoped<ClassQueryService>();
services.AddScoped<IClassPaymentHooks>(provider => provider.GetRequiredService<ClassService>());
services.AddScoped<IJobHandler, ExpireEnrollmentJob>();
services.AddScoped<PublicProfileService>();
services.AddPublicRateLimit();
services.AddScoped<IPublicDirectoryRepository, PublicDirectoryRepository>();
services.AddSingleton<PublicDirectoryService>();
services.AddScoped<IJobHandler, DeleteRemoteImageJob>();
services.AddMemoryCache();
services.AddSingleton<SubscriptionGate>();
services.AddScoped<SubscriptionBillingService>();
services.AddScoped<IJobHandler, VerifySubscriptionChargeJob>();
services.AddScoped<AgentTokenService>();
services.AddPersistentLogging(configuration, builder.Environment.ContentRootPath);
services.AddBackgroundJobs(configuration);
services.AddSingleton<IIdempotencyStore, IdempotencyStore>();
services.AddScoped<IdempotencyFilter>();
services.AddScoped<ICourtRepository, CourtRepository>();
services.AddScoped<CourtService>();
services.AddScoped<IPaymentPolicyRepository, PaymentPolicyRepository>();
services.AddScoped<IEmployeeRepository, EmployeeRepository>();
services.AddScoped<IAvailabilityRepository, AvailabilityRepository>();
services.AddScoped<IRateRepository, RateRepository>();
services.AddScoped<PaymentPolicyService>();
services.AddScoped<EmployeeService>();
services.AddSingleton<BusinessCalendar>();
services.AddScoped<AvailabilityService>();
services.AddScoped<RateService>();
services.AddScoped<IBookingRepository, BookingRepository>();
services.AddScoped<DayPlanner>();
services.AddScoped<BookingService>();
services.AddScoped<ICashRepository, CashRepository>();
services.AddScoped<CashService>();
services.AddFactusPay();
services.AddScoped<IPaymentRepository, PaymentRepository>();
services.AddScoped<PaymentGatewayService>();
services.AddScoped<PaymentSettlement>();
services.AddScoped<IJobHandler, VerifyPaymentJob>();
services.AddAgentWebhook();
services.AddScoped<AgentNotifier>();
services.AddScoped<AgentWebhookService>();
services.AddScoped<IJobHandler, AgentNotifyJob>();
services.AddScoped<BookingPaymentService>();
services.AddScoped<ICustomerRepository, CustomerRepository>();
services.AddScoped<IAuditRepository, AuditRepository>();
services.AddScoped<CustomerService>();
services.AddScoped<AgentBookingService>();
services.AddExceptionHandler<ApiExceptionHandler>();
services.AddProblemDetails();
services.AddRequestTimeouts(options =>
    options.DefaultPolicy = new RequestTimeoutPolicy { Timeout = TimeSpan.FromSeconds(10) });
services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins(configuration.GetSection("Cors:Origins").Get<string[]>() ?? [])
    .AllowAnyHeader()
    .AllowAnyMethod()
    .WithExposedHeaders(RequestLogging.Header, IdempotencyFilter.ReplayHeader)));

var app = builder.Build();

if (app.Configuration.GetValue("Database:MigrateOnStartup", false))
{
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}

await PlatformBootstrap.EnsureOwnerAsync(app.Services);

if (app.Configuration.GetValue("Proxy:Enabled", false))
{
    var forwarded = new ForwardedHeadersOptions { ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto };
    forwarded.KnownIPNetworks.Clear();
    forwarded.KnownProxies.Clear();
    app.UseForwardedHeaders(forwarded);
}

var logOptions = app.Services.GetRequiredService<LogOptions>();
app.Logger.LogInformation("Logs are written to {LogDirectory} ({Store})",
    logOptions.Directory, string.IsNullOrWhiteSpace(logOptions.MongoConnectionString) ? "files only" : "files and MongoDB");

app.UseMiddleware<RequestLogging>();
app.UseExceptionHandler();
app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.UseMiddleware<SubscriptionGateMiddleware>();
app.UseRequestTimeouts();
app.MapControllers();
app.MapGet("/health", async (AppDbContext db, CancellationToken token) =>
    await db.Database.CanConnectAsync(token) ? Results.Ok() : Results.StatusCode(StatusCodes.Status503ServiceUnavailable))
    .AllowAnonymous();

app.Run();

public partial class Program;
