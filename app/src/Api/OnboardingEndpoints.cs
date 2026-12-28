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
        static MemberProfileDto Profile(ICurrentMember member, IOnboarding onboarding, IPilotRoles roles) =>
            onboarding.Read(member.MemberId) with { Role = roles.Role(member.MemberId) };
        group.MapGet("", Profile);
        group.MapPatch("/preferences", (UpdatePreferences change, ICurrentMember member, IOnboarding onboarding, IPilotRoles roles) =>
        {
            onboarding.Update(member.MemberId, change);
            return Profile(member, onboarding, roles);
        });
        group.MapPost("/consents", (RecordConsent decision, ICurrentMember member, IOnboarding onboarding, IPilotRoles roles) =>
        {
            onboarding.Record(member.MemberId, decision);
            return Profile(member, onboarding, roles);
        });
    }
}
