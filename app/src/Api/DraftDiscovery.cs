using System.Security.Cryptography;
using System.Text.Json;
using Buildwise.Api.Auth;
using Buildwise.Application;
using Microsoft.AspNetCore.DataProtection;

internal sealed record DraftPageDto(IReadOnlyList<DraftSummaryDto> Items, string? NextCursor, bool HasMore);

internal sealed class DraftDiscovery(IDraftQueries queries)
{
    private const int PageSize = 20;
    // A restart invalidates pagination tokens only. Rediscover persisted drafts from page one.
    private readonly IDataProtectionProvider cursors = new EphemeralDataProtectionProvider();

    public IResult List(IQueryCollection query, string ownerId)
    {
        if (query.Keys.Any(key => key is not ("status" or "cursor")) ||
            query["status"].Count != 1 || query["status"][0] != "draft")
            return InvalidQuery();

        var protector = cursors.CreateProtector("attempts.draft.v1", ownerId);
        DraftPosition? after = null;
        if (query.TryGetValue("cursor", out var cursor))
        {
            if (cursor.Count != 1 || cursor[0] is not { Length: > 0 and <= 1024 } token)
                return InvalidQuery();
            try
            {
                after = JsonSerializer.Deserialize<DraftPosition>(protector.Unprotect(token));
                if (after is null) return InvalidQuery();
            }
            catch (CryptographicException) { return InvalidQuery(); }
        }

        var rows = queries.ListDrafts(ownerId, after, PageSize + 1);
        var more = rows.Count > PageSize;
        var items = rows.Take(PageSize).ToArray();
        var next = more ? protector.Protect(JsonSerializer.Serialize(
            new DraftPosition(items[^1].StartedAt, items[^1].Id))) : null;
        return Results.Ok(new DraftPageDto(items, next, more));
    }

    private static IResult InvalidQuery() =>
        AccessProblem.Create(400, "invalid_request", "Request status=draft with a valid cursor or restart from the first page.");
}
