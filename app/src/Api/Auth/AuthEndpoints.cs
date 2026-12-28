using Buildwise.Application.Auth;
using Buildwise.Application;
using Buildwise.Application.Identity;

namespace Buildwise.Api.Auth;

public static class AuthEndpoints
{
    public const string AccountRateLimitPolicy = "password-account";

    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder endpoints, bool enableTestLinks)
    {
        endpoints.MapPost("/api/v1/auth/signup", (PasswordAccountCommand command,
            IPasswordAccountService accounts, ISessionStore sessions, IOnboarding onboarding, IPilotRoles roles, HttpContext context) =>
        {
            try
            {
                var session = accounts.SignUp(command);
                RotateSession(context, sessions, session);
                context.Response.Headers.CacheControl = "no-store";
                return Results.Created("/api/v1/me", Profile(session.MemberId, onboarding, roles));
            }
            catch (AccountAuthException error) { return AccountProblem(error); }
        }).RequireRateLimiting(AccountRateLimitPolicy);
        endpoints.MapPost("/api/v1/auth/login", (PasswordAccountCommand command,
            IPasswordAccountService accounts, ISessionStore sessions, IOnboarding onboarding, IPilotRoles roles, HttpContext context) =>
        {
            try
            {
                var session = accounts.Login(command);
                RotateSession(context, sessions, session);
                context.Response.Headers.CacheControl = "no-store";
                return Results.Ok(Profile(session.MemberId, onboarding, roles));
            }
            catch (AccountAuthException error) { return AccountProblem(error); }
        }).RequireRateLimiting(AccountRateLimitPolicy);

        if (enableTestLinks)
        {
            endpoints.MapPost("/api/v1/auth/request-link", (RequestLinkCommand command, IAuthService auth) =>
            {
                var result = auth.RequestLink(command);
                return Results.Ok(result);
            });
            endpoints.MapPost("/api/v1/auth/consume-link", (ConsumeLinkCommand command, IAuthService auth,
                ISessionStore sessions, IOnboarding onboarding, IPilotRoles roles, HttpContext context) =>
            {
                try
                {
                    var session = auth.ConsumeLink(command);
                    RotateSession(context, sessions, session);
                    context.Response.Headers.CacheControl = "no-store";
                    return Results.Ok(Profile(session.MemberId, onboarding, roles));
                }
                catch (InvalidOperationException) { return AccessProblem.Create(400, "invalid_link", "The test sign-in link is invalid or expired."); }
            });
        }

        endpoints.MapPost("/api/v1/auth/logout", (HttpContext context, ISessionStore sessions) =>
        {
            if (SessionResolver.BearerCredential(context.Request) is string token)
                sessions.Revoke(token);
            if (context.Request.Cookies[SessionResolver.CookieName] is string cookie)
                sessions.Revoke(cookie);
            context.Response.Cookies.Delete(SessionResolver.CookieName, Cookie(context));
            context.Response.Headers.CacheControl = "no-store";
            return Results.NoContent();
        });
        return endpoints;
    }

    private static MemberProfileDto Profile(string memberId, IOnboarding onboarding, IPilotRoles roles) =>
        onboarding.Read(memberId) with { Role = roles.Role(memberId) };

    private static IResult AccountProblem(AccountAuthException error) => error.Code switch
    {
        AccountFailureCode.InvalidRequest => AccessProblem.Create(400, "invalid_request", error.Message),
        AccountFailureCode.AccountUnavailable => AccessProblem.Create(409, "account_unavailable", error.Message),
        AccountFailureCode.InvalidCredentials => AccessProblem.Create(401, "invalid_credentials", error.Message),
        _ => AccessProblem.Create(400, "invalid_request", "The request could not be completed.")
    };

    private static void RotateSession(HttpContext context, ISessionStore sessions, AuthSessionDto session)
    {
        if (SessionResolver.BearerCredential(context.Request) is string bearer)
            sessions.Revoke(bearer);
        if (context.Request.Cookies[SessionResolver.CookieName] is string cookie)
            sessions.Revoke(cookie);
        var options = Cookie(context);
        options.Expires = session.ExpiresAt;
        context.Response.Cookies.Append(SessionResolver.CookieName, session.SessionId, options);
    }

    private static CookieOptions Cookie(HttpContext context) => new()
    {
        HttpOnly = true,
        SameSite = SameSiteMode.Strict,
        Secure = context.Request.IsHttps ||
            bool.TryParse(Environment.GetEnvironmentVariable("BUILDWISE_COOKIE_SECURE"), out var secure) && secure,
        Path = "/api/v1"
    };
}
