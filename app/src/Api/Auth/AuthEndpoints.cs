using Buildwise.Application.Auth;

namespace Buildwise.Api.Auth;

public static class AuthEndpoints
{
    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapPost("/api/v1/auth/request-link", (RequestLinkCommand command, IAuthService auth) =>
            Results.Ok(auth.RequestLink(command)));
        endpoints.MapPost("/api/v1/auth/consume-link", (ConsumeLinkCommand command, IAuthService auth, HttpContext context) =>
        {
            try
            {
                var session = auth.ConsumeLink(command);
                var options = Cookie(context);
                options.Expires = session.ExpiresAt;
                context.Response.Cookies.Append(SessionResolver.CookieName, session.SessionId, options);
                context.Response.Headers.CacheControl = "no-store";
                return Results.Ok(session);
            }
            catch (InvalidOperationException ex) { return Results.BadRequest(new { code = "invalid_link", detail = ex.Message }); }
        });
        endpoints.MapPost("/api/v1/auth/logout", (HttpContext context, ISessionStore sessions) =>
        {
            if (SessionResolver.Credential(context.Request) is string token)
                sessions.Revoke(token);
            if (context.Request.Headers.ContainsKey("Authorization")
                && context.Request.Cookies[SessionResolver.CookieName] is string cookie)
                sessions.Revoke(cookie);
            context.Response.Cookies.Delete(SessionResolver.CookieName, Cookie(context));
            return Results.NoContent();
        });
        return endpoints;
    }

    private static CookieOptions Cookie(HttpContext context) => new()
    {
        HttpOnly = true,
        SameSite = SameSiteMode.Strict,
        Secure = context.Request.IsHttps,
        Path = "/api/v1"
    };
}
