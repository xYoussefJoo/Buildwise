using System.Reflection;
using System.Text.Json;
using Buildwise.Application;

namespace Buildwise.Infrastructure;

public sealed class EmbeddedPublishedModuleProvider : IPublishedModuleProvider
{
    private readonly PublishedModule? cleanCode;

    public EmbeddedPublishedModuleProvider()
    {
        using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("Buildwise.CleanCode.module.json");
        if (stream is null) throw new InvalidOperationException("The published Clean Code module resource is missing.");
        using var document = JsonDocument.Parse(stream);
        var root = document.RootElement;
        var slug = root.GetProperty("moduleSlug").GetString() ?? throw new InvalidOperationException("Module slug is missing.");
        var version = root.GetProperty("version").GetInt32();
        var lessonIds = root.GetProperty("lessons").EnumerateArray()
            .Select(lesson => lesson.GetProperty("lessonId").GetString() ?? "")
            .Where(id => id.Length > 0).ToHashSet(StringComparer.Ordinal);
        if (version < 1 || lessonIds.Count != root.GetProperty("lessons").GetArrayLength())
            throw new InvalidOperationException("Published module metadata is invalid.");
        cleanCode = new(slug, version, FileContent(stream), lessonIds);
    }

    public PublishedModule? Current(string moduleSlug) =>
        string.Equals(moduleSlug, cleanCode?.ModuleSlug, StringComparison.Ordinal) ? cleanCode : null;

    public PublishedModule? Get(string moduleSlug, int version) =>
        Current(moduleSlug) is { } module && module.Version == version ? module : null;

    private static string FileContent(Stream stream)
    {
        stream.Position = 0;
        using var reader = new StreamReader(stream);
        return reader.ReadToEnd();
    }
}
