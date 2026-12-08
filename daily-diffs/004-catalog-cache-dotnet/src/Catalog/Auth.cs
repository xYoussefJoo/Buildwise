namespace Catalog;

public static class Auth
{
    /// <summary>
    /// Every shop owner signs in through the platform gateway, which passes the
    /// owner's store id in X-Store-Id. Requests without it never reach this API.
    /// </summary>
    public static long? CurrentStoreId(HttpContext context) =>
        long.TryParse(context.Request.Headers["X-Store-Id"], out var id) && id > 0 ? id : null;
}
