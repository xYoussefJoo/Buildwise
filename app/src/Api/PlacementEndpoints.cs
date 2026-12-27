using Buildwise.Api.Auth;
using Buildwise.Application.Identity;
using Buildwise.Infrastructure.Persistence;

internal static class PlacementEndpoints
{
    internal sealed record StartRequest(string Track, string Level);

    public static IServiceCollection AddPlacementWorkspace(this IServiceCollection services, string path) =>
        services.AddSingleton(new PlacementWorkspace(path, TimeProvider.System));

    public static void MapPlacementWorkspace(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/v1/placements");
        group.AddEndpointFilter(async (context, next) =>
        {
            context.HttpContext.Response.Headers.CacheControl = "no-store";
            try { return await next(context); }
            catch (ArgumentException ex) { return AccessProblem.Create(400, "invalid_request", ex.Message); }
            catch (UnauthorizedAccessException) { return AccessProblem.Create(403, "forbidden", "Access denied."); }
            catch (KeyNotFoundException) { return AccessProblem.Create(404, "not_found", "Placement not found."); }
            catch (PlacementConflictException) { return AccessProblem.Create(409, "placement_conflict", "Check placement status."); }
            catch (PlacementUnavailableException)
            {
                return AccessProblem.Create(422, "placement_unavailable", "No unseen placement is currently available.");
            }
        });
        group.MapPost("/start", (StartRequest request, ICurrentMember member, PlacementWorkspace workspace) =>
            workspace.Start(member.MemberId, request.Track, request.Level));
        group.MapGet("/{id:guid}", (Guid id, ICurrentMember member, PlacementWorkspace workspace) =>
            workspace.Get(member.MemberId, id));
        group.MapPut("/{id:guid}/draft", (Guid id, PlacementDraft draft, ICurrentMember member, PlacementWorkspace workspace) =>
            workspace.Save(member.MemberId, id, draft));
        group.MapPost("/{id:guid}/submit", (Guid id, ICurrentMember member, PlacementWorkspace workspace) =>
            workspace.Submit(member.MemberId, id));
        group.MapGet("/{id:guid}/result", (Guid id, ICurrentMember member, PlacementWorkspace workspace) =>
            workspace.Result(member.MemberId, id));
    }
}
