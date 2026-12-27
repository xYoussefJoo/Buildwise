using Buildwise.Application.Identity;
using Buildwise.Infrastructure.Persistence;

public static class ProgressEndpoints
{
    public static void MapProgress(this IEndpointRouteBuilder endpoints, string path)
    {
        var progress = new Progress(path);
        endpoints.MapGet("/api/v1/progress", (ICurrentMember member, HttpResponse response) =>
        {
            response.Headers.CacheControl = "no-store";
            return Results.Ok(progress.Read(member.MemberId));
        });
        endpoints.MapGet("/api/v1/mistakes", (ICurrentMember member, HttpResponse response) =>
        {
            response.Headers.CacheControl = "no-store";
            return Results.Ok(new { items = progress.Mistakes(member.MemberId), nextCursor = (string?)null, hasMore = false });
        });
    }
}
