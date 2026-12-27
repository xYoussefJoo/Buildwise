using Buildwise.Api.Auth;
using Buildwise.Application;
using Buildwise.Application.Identity;
using Buildwise.Infrastructure.Auth;
using Buildwise.Infrastructure.Persistence;

public static class OnboardingEndpoints
{
    public static void AddOnboarding(this IServiceCollection services, string path)
    {
        var addresses = Environment.GetEnvironmentVariable("BUILDWISE_TEST_INVITES") ?? "";
        services.AddSingleton(new InvitePolicy(addresses.Split(',', StringSplitOptions.RemoveEmptyEntries)));
        services.AddSingleton<IOnboarding>(new SqliteOnboarding(path));
    }

    public static void MapOnboarding(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/api/v1/me");
        group.AddEndpointFilter(async (context, next) =>
        {
            context.HttpContext.Response.Headers.CacheControl = "no-store";
            try { return await next(context); }
            catch (ArgumentException ex) { return AccessProblem.Create(400, "invalid_request", ex.Message); }
        });
        group.MapGet("", (ICurrentMember member, IOnboarding onboarding) => onboarding.Read(member.MemberId));
        group.MapPatch("/preferences", (UpdatePreferences change, ICurrentMember member, IOnboarding onboarding) =>
        {
            onboarding.Update(member.MemberId, change);
            return onboarding.Read(member.MemberId);
        });
        group.MapPost("/consents", (RecordConsent decision, ICurrentMember member, IOnboarding onboarding) =>
        {
            onboarding.Record(member.MemberId, decision);
            return onboarding.Read(member.MemberId);
        });
    }
}
