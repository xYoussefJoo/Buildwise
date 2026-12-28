using Buildwise.Application.Auth;
using Buildwise.Infrastructure.Auth;

namespace Buildwise.Api.Auth;

internal sealed class TestLinkSender(string path) : IAuthLinkSender
{
    public static bool IsEnabled(string? databasePath)
    {
        if (!string.Equals(Environment.GetEnvironmentVariable("BUILDWISE_ENABLE_TEST_LINKS"), "true", StringComparison.OrdinalIgnoreCase)
            || !IsTemporaryFile(databasePath)) return false;

        var path = Environment.GetEnvironmentVariable("BUILDWISE_TEST_LINK_SINK");
        return IsTemporaryFile(path);
    }

    public static IAuthLinkSender Create(string? databasePath) => IsEnabled(databasePath)
        ? new TestLinkSender(Path.GetFullPath(Environment.GetEnvironmentVariable("BUILDWISE_TEST_LINK_SINK")!))
        : new NullAuthLinkSender();

    private static bool IsTemporaryFile(string? path)
    {
        if (string.IsNullOrWhiteSpace(path) || !Path.IsPathFullyQualified(path)) return false;
        var file = new FileInfo(path);
        var relative = Path.GetRelativePath(Path.GetTempPath(), file.FullName);
        if (relative is "." or ".." || Directory.Exists(file.FullName)
            || Path.IsPathRooted(relative) || relative.StartsWith(".." + Path.DirectorySeparatorChar)
            || file.LinkTarget != null)
            return false;

        for (var parent = file.Directory; parent != null && Path.GetRelativePath(Path.GetTempPath(), parent.FullName) != "."; parent = parent.Parent)
            if (!parent.Exists || parent.LinkTarget != null)
                return false;

        return true;
    }

    public void Send(string email, string token) => File.WriteAllText(path, token);
}
