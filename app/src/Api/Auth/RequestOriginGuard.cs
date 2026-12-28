namespace Buildwise.Api.Auth;

internal sealed class RequestOriginGuard(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context, IHostEnvironment environment)
    {
        if (context.Request.Method is not ("GET" or "HEAD" or "OPTIONS"))
        {
            var fetchSite = context.Request.Headers["Sec-Fetch-Site"].ToString();
            var origin = context.Request.Headers.Origin.ToString();
            var expected = Environment.GetEnvironmentVariable("BUILDWISE_WEB_ORIGIN")?.TrimEnd('/');
            var originMismatch = false;
            if (origin.Length > 0)
            {
                if (!Uri.TryCreate(origin, UriKind.Absolute, out var actual))
                    originMismatch = true;
                else
                {
                    var actualOrigin = actual.GetLeftPart(UriPartial.Authority).TrimEnd('/');
                    var developmentOrigins = new[] { "http://localhost:3000", "http://127.0.0.1:3000" };
                    var allowed = !string.IsNullOrWhiteSpace(expected)
                        ? string.Equals(actualOrigin, expected, StringComparison.OrdinalIgnoreCase)
                        : environment.IsDevelopment() && developmentOrigins.Contains(actualOrigin, StringComparer.OrdinalIgnoreCase);
                    originMismatch = !allowed;
                }
            }

            if (string.Equals(fetchSite, "cross-site", StringComparison.OrdinalIgnoreCase) || originMismatch)
            {
                context.Response.Headers.CacheControl = "no-store";
                await AccessProblem.Create(403, "cross_site_request", "This request was blocked.").ExecuteAsync(context);
                return;
            }
        }

        await next(context);
    }
}
