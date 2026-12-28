using Buildwise.Application;
using Microsoft.EntityFrameworkCore;

namespace Buildwise.Infrastructure.Persistence;

internal sealed record ModuleLessonCompletionRow(string MemberId, string ModuleSlug, int Version, string LessonId);

public sealed class SqliteModuleProgressStore(string path) : IModuleProgressStore
{
    public ModuleProgressDto Get(string memberId, PublishedModule module)
    {
        using var db = new BuildwiseDb(path);
        var lessonIds = db.Set<ModuleLessonCompletionRow>()
            .Where(row => row.MemberId == memberId && row.ModuleSlug == module.ModuleSlug && row.Version == module.Version)
            .Select(row => row.LessonId).ToArray();
        return new(module.ModuleSlug, module.Version, lessonIds);
    }

    public ModuleProgressDto Set(string memberId, PublishedModule module, string lessonId, bool completed)
    {
        if (!module.LessonIds.Contains(lessonId)) throw new ArgumentException("Lesson is unavailable.");
        using var db = new BuildwiseDb(path);
        var key = new object[] { memberId, module.ModuleSlug, module.Version, lessonId };
        var row = db.Set<ModuleLessonCompletionRow>().Find(key);
        if (completed && row is null) db.Add(new ModuleLessonCompletionRow(memberId, module.ModuleSlug, module.Version, lessonId));
        if (!completed && row is not null) db.Remove(row);
        db.SaveChanges();
        return Get(memberId, module);
    }
}
