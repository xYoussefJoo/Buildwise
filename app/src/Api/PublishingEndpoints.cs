using System.Text.Json.Serialization;
using Buildwise.Api.Auth;
using Buildwise.Application;
using Buildwise.Application.Identity;
using Buildwise.Infrastructure.Persistence;

internal static class PublishingEndpoints
{
    [JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
    internal sealed record StageRequest(string StableId);

    public static void AddPublishing(this IServiceCollection services, string path)
    {
        var inventory = new SyntheticPublications(path);
        services.AddSingleton(inventory);
        services.AddSingleton<ILearnerContentProvider>(inventory);
    }

    public static void MapPublishing(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/admin");
        group.AddEndpointFilter(async (context, next) =>
        {
            context.HttpContext.Response.Headers.CacheControl = "no-store";
            var services = context.HttpContext.RequestServices;
            var actor = services.GetRequiredService<ICurrentMember>().MemberId;
            if (services.GetRequiredService<IPilotRoles>().Role(actor) != "admin")
                return AccessProblem.Create(403, "forbidden", "Administrator role required.");
            try { return await next(context); }
            catch (PublicationConflictException)
            {
                return AccessProblem.Create(409, "publication_conflict", "Refresh the inventory and check the publication state.");
            }
            catch (KeyNotFoundException)
            {
                return AccessProblem.Create(404, "not_found", "Unknown exercise.");
            }
        });

        group.MapGet("/content", (SyntheticPublications inventory) => new { items = inventory.List() });
        group.MapPost("/import", (StageRequest request, SyntheticPublications inventory, ICurrentMember member) =>
        {
            try { return Results.Ok(inventory.Change(member.MemberId, request.StableId, "import")); }
            catch (KeyNotFoundException)
            {
                return AccessProblem.Create(400, "invalid_request", "Select an existing synthetic exercise.");
            }
        });
        foreach (var action in new[] { "approve", "publish", "unpublish" })
        {
            group.MapPost("/content/{stableId}/" + action,
                (string stableId, SyntheticPublications inventory, ICurrentMember member) =>
                    inventory.Change(member.MemberId, stableId, action));
        }
    }
}
