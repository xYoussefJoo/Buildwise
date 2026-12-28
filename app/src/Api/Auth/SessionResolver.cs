using Buildwise.Application.Auth;
using Buildwise.Application.Identity;
using System.Net.Http.Headers;

namespace Buildwise.Api.Auth;

internal sealed class RequestCurrentMember : ICurrentMember
{
    private string? memberId;
    public string MemberId => memberId ?? throw new InvalidOperationException("No authenticated member.");
    public void Authenticate(string id) => memberId = id;
}

internal sealed class SessionResolver(RequestDelegate next)
{
    public const string CookieName = "bw_session";

    public static string? Credential(HttpRequest request)
    {
        if (!request.Headers.TryGetValue("Authorization", out var header))
            return request.Cookies[CookieName];

        return BearerCredential(request);
    }

    public static string? BearerCredential(HttpRequest request) =>
        request.Headers.TryGetValue("Authorization", out var header) && header.Count == 1
        && AuthenticationHeaderValue.TryParse(header[0], out var value)
        && value.Scheme.Equals("Bearer", StringComparison.OrdinalIgnoreCase) ? value.Parameter : null;

    public async Task InvokeAsync(HttpContext context, ISessionStore sessions, RequestCurrentMember member)
    {
        var path = context.Request.Path;
        if (path.StartsWithSegments("/api/v1/auth"))
            context.Response.Headers.CacheControl = "no-store";
        if (path.StartsWithSegments("/api/v1") && !path.StartsWithSegments("/api/v1/auth"))
        {
            context.Response.Headers.CacheControl = "no-store";
            if (HttpMethods.IsGet(context.Request.Method) && path == "/api/v1/catalog")
            {
                await next(context);
                return;
            }
            if (Credential(context.Request) is not string token || sessions.Resolve(token) is not string id)
            {
                await AccessProblem.Create(401, "unauthenticated", "A valid session is required.").ExecuteAsync(context);
                return;
            }
            member.Authenticate(id);
        }
        await next(context);
    }
}

internal static class AccessProblem
{
    public static IResult Create(int status, string code, string detail) =>
        Results.Problem(statusCode: status, detail: detail,
            extensions: new Dictionary<string, object?> { ["code"] = code });
}
