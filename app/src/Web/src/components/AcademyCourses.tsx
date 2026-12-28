import Image from "next/image";
import Link from "next/link";
import { Glyph } from "@/components/BrandMark";
import { api, ApiError } from "@/lib/api";
import type { CatalogModuleDto, ModuleDetailDto, ModuleProgressDto } from "@/lib/types";

export type Course = {
  module: CatalogModuleDto;
  detail: ModuleDetailDto | null;
  progress: ModuleProgressDto | null;
};

export function courseTitle(module: CatalogModuleDto): string {
  return module.slug === "clean-code" ? "Clean Code" : module.title;
}

export function courseCategory(module: CatalogModuleDto): string {
  if (module.slug === "clean-code") return "Code quality";
  if (module.slug.includes("review")) return "Code review";
  if (module.slug.includes("data")) return "Databases";
  if (module.slug.includes("system") || module.slug.includes("tech")) return "Architecture";
  return "Engineering";
}

export function courseArtwork(module: CatalogModuleDto): string {
  const index = module.slug === "clean-code"
    ? 1
    : module.slug.includes("review")
      ? 2
      : module.slug.includes("data")
        ? 4
        : 3;
  return `/academy/${index}.svg`;
}

export function courseDescription(course: Course): string {
  if (course.module.slug === "clean-code") {
    return "Learn to write clear, dependable code and explain the trade-offs behind your choices.";
  }
  if (course.module.slug === "how-senior-engineers-review-code") {
    return "Practice reading a change, finding behavior risks, and suggesting a useful test.";
  }
  const objective = course.detail?.objectives?.[0];
  return objective || `Learn and practice ${course.module.title.toLowerCase()} step by step.`;
}

export async function loadCourse(module: CatalogModuleDto): Promise<Course> {
  try {
    const detail = await api.moduleDetail(module.slug);
    let progress: ModuleProgressDto | null = null;
    if (detail.lessons?.length) {
      try {
        progress = await api.moduleProgress(module.slug, module.version ?? detail.version ?? 1);
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 404)) throw error;
      }
    }
    return { module, detail, progress };
  } catch {
    return { module, detail: null, progress: null };
  }
}

export async function loadPublishedCourses(limit?: number): Promise<Course[]> {
  const catalog = await api.catalog();
  const modules = catalog.items
    .flatMap((pillar) => pillar.modules)
    .filter((module) => module.status === "published");
  const unique = [...new Map(modules.map((module) => [`${module.slug}:${module.version ?? 1}`, module])).values()];
  const slice = typeof limit === "number" ? unique.slice(0, limit) : unique;
  return Promise.all(slice.map(loadCourse));
}

export function validCompletedCount(detail: ModuleDetailDto | null, progress: ModuleProgressDto | null): number {
  const lessons = detail?.lessons ?? [];
  if (!lessons.length || !progress) return 0;
  const validIds = new Set(lessons.map((lesson) => lesson.lessonId));
  return progress.completedLessonIds.filter((id) => validIds.has(id)).length;
}

export function CourseCard({ course }: { course: Course }) {
  const lessons = course.detail?.lessons ?? [];
  const total = lessons.length;
  const completed = validCompletedCount(course.detail, course.progress);
  const nextLesson = lessons.find((lesson) => !course.progress?.completedLessonIds.includes(lesson.lessonId));
  const completedAll = total > 0 && completed >= total;
  const href = nextLesson
    ? `/app/modules/${encodeURIComponent(course.module.slug)}?lesson=${encodeURIComponent(nextLesson.lessonId)}`
    : `/app/modules/${encodeURIComponent(course.module.slug)}`;
  const action = total === 0 ? "Start course" : completedAll ? "Review course" : completed > 0 ? "Continue" : "Start course";
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <article className="card course-card" aria-labelledby={`course-${course.module.slug}`}>
      <Image
        src={courseArtwork(course.module)}
        alt=""
        aria-hidden="true"
        className="course-art"
        width={360}
        height={135}
        unoptimized
      />
      <div>
        <span className="eyebrow">{courseCategory(course.module)}</span>
        <h2 id={`course-${course.module.slug}`}>{courseTitle(course.module)}</h2>
        <p className="course-card__description">{courseDescription(course)}</p>
      </div>
      <div style={{ width: "100%", marginTop: "auto", display: "grid", gap: 10 }}>
        {completed > 0 && total > 0 ? (
          <div className="academy-meter" aria-hidden="true">
            <span style={{ width: `${pct}%` }} />
          </div>
        ) : null}
        <div className="course-card__footer">
          {total > 0 ? (
            <p className="small muted" style={{ margin: 0, display: "inline-flex", alignItems: "center", gap: 6 }} role="status">
              <Glyph name="book" />
              <span>
                {completedAll
                  ? `All ${total} lessons complete`
                  : completed > 0
                    ? `${completed} of ${total} lessons`
                    : `${total} guided lessons`}
              </span>
            </p>
          ) : (
            <p className="small muted" style={{ margin: 0, display: "inline-flex", alignItems: "center", gap: 6 }}>
              <Glyph name="book" />
              <span>Guided course and practice</span>
            </p>
          )}
          <Link className="btn-primary" href={href}>
            <span>{action}</span>
            <Glyph name="right" />
          </Link>
        </div>
      </div>
      {course.detail === null ? (
        <p className="small muted" style={{ margin: 0 }}>Open this course to retry loading its details.</p>
      ) : null}
    </article>
  );
}
