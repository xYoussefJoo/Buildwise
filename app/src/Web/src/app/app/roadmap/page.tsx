"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Glyph } from "@/components/BrandMark";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import {
  CourseCard,
  courseCategory,
  courseDescription,
  courseTitle,
  loadPublishedCourses,
  validCompletedCount,
  type Course,
} from "@/components/AcademyCourses";

export default function CoursesPage() {
  const { profile, loading: profileLoading, error: profileError, reload: reloadProfile } = useMemberProfile();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"All" | "In progress" | "Completed">("All");
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const results = await loadPublishedCourses();
      setCourses(results);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (profile) void loadCourses();
  }, [profile, loadCourses]);

  const published = useMemo(
    () => courses.filter((course) => course.module.status === "published"),
    [courses],
  );

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return published.filter((c) => {
      const count = validCompletedCount(c.detail, c.progress);
      const total = c.detail?.lessons?.length ?? 0;
      const matchesFilter =
        filter === "All" ||
        (filter === "Completed" ? total > 0 && count >= total : count > 0 && count < total);
      const searchable = `${courseTitle(c.module)} ${c.module.title} ${courseCategory(c.module)} ${courseDescription(c)}`.toLowerCase();
      return matchesFilter && (!q || searchable.includes(q));
    });
  }, [published, filter, query]);

  if (profileLoading) {
    return (
      <>
        <AppShell mode="member" />
        <main id="main-content" className="container">
          <div className="card" role="status" aria-busy="true">
            <div className="skel" style={{ width: "45%" }} />
            <div className="skel" style={{ width: "75%" }} />
          </div>
        </main>
      </>
    );
  }

  if (profileError || !profile) {
    return <AuthRequiredState error={profileError} onRetry={reloadProfile} />;
  }

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container">
        <div className="page-header">
          <div>
            <h1>Explore courses</h1>
            <p className="muted">Choose any course, or follow a suggested path.</p>
          </div>
          <Link href="/app/path" className="btn-secondary">
            <span>Learning path</span>
            <Glyph name="right" />
          </Link>
        </div>

        {loading ? (
          <div className="academy-grid" role="status" aria-busy="true" aria-label="Loading published courses">
            <div className="card">
              <div className="skel" style={{ width: "58%" }} />
              <div className="skel" style={{ width: "90%" }} />
            </div>
            <div className="card">
              <div className="skel" style={{ width: "62%" }} />
              <div className="skel" style={{ width: "86%" }} />
            </div>
          </div>
        ) : error ? (
          <section className="empty-box" role="alert">
            <h2>Courses couldn’t load</h2>
            <p>Try again. Your saved progress is still on your account.</p>
            <button type="button" className="btn-primary" onClick={() => void loadCourses()}>
              Try again
            </button>
          </section>
        ) : published.length === 0 ? (
          <section className="empty-box" role="status">
            <h2>No courses are available right now</h2>
            <p>Check back later, or open Practice to work on a short exercise.</p>
            <Link href="/app/exercises" className="btn-secondary">
              Open Practice
            </Link>
          </section>
        ) : (
          <section aria-label="Available courses">
            <div className="course-toolbar">
              {(["All", "In progress", "Completed"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  className="chip"
                  aria-pressed={f === filter}
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="course-search">
              <input
                type="search"
                aria-label="Search courses"
                placeholder="Search by subject or course name"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            {matches.length === 0 ? (
              <p className="muted" role="status">
                No courses match. Try a different filter.
              </p>
            ) : (
              <div className="academy-grid">
                {matches.map((course) => (
                  <CourseCard key={`${course.module.slug}:${course.module.version ?? 1}`} course={course} />
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </>
  );
}
