using Buildwise.Api.Auth;
using Buildwise.Application.Identity;
using Buildwise.Infrastructure.Persistence;

internal static class ReviewEndpoints
{
    public static void MapReviews(this IEndpointRouteBuilder app, string path)
    {
        var group = app.MapGroup("/api/v1/admin/reviews");
        group.AddEndpointFilter(async (context, next) =>
        {
            context.HttpContext.Response.Headers.CacheControl = "no-store";
            try { return await next(context); }
            catch (UnauthorizedAccessException) { return AccessProblem.Create(403, "forbidden", "Access denied."); }
            catch (KeyNotFoundException) { return AccessProblem.Create(404, "not_found", "Review unavailable."); }
            catch (ReviewConflictException) { return AccessProblem.Create(409, "review_unavailable", "Submission required."); }
            catch (ArgumentException ex) { return AccessProblem.Create(400, "invalid_request", ex.Message); }
        });
        group.MapGet("", (ICurrentMember actor, IPilotRoles roles) =>
            new { items = new ReviewService(path, roles).List(actor.MemberId), nextCursor = (string?)null, hasMore = false });
        group.MapPost("/{id:guid}/score", (Guid id, ReviewScore score, ICurrentMember actor, IPilotRoles roles) =>
            new ReviewService(path, roles).Grade(actor.MemberId, id, score));
    }
}
