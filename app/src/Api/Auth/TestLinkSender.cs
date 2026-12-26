using Buildwise.Application.Auth;
using Buildwise.Infrastructure.Auth;

namespace Buildwise.Api.Auth;

internal sealed class TestLinkSender(string path) : IAuthLinkSender
{
    public static IAuthLinkSender Create()
    {
        var path = Environment.GetEnvironmentVariable("BUILDWISE_TEST_LINK_SINK");
        if (string.IsNullOrWhiteSpace(path) || !Path.IsPathFullyQualified(path))
            return new NullAuthLinkSender();

        var file = new FileInfo(path);
        var relative = Path.GetRelativePath(Path.GetTempPath(), file.FullName);
        if (relative is "." or ".." || Directory.Exists(file.FullName)
            || Path.IsPathRooted(relative) || relative.StartsWith(".." + Path.DirectorySeparatorChar)
            || file.LinkTarget != null)
            return new NullAuthLinkSender();

        for (var parent = file.Directory; parent != null && Path.GetRelativePath(Path.GetTempPath(), parent.FullName) != "."; parent = parent.Parent)
            if (!parent.Exists || parent.LinkTarget != null)
                return new NullAuthLinkSender();

        return new TestLinkSender(file.FullName);
    }

    public void Send(string email, string token) => File.WriteAllText(path, token);
}
