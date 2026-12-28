"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Glyph } from "@/components/BrandMark";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import {
  courseTitle,
  loadPublishedCourses,
  validCompletedCount,
  type Course,
} from "@/components/AcademyCourses";

export default function LearningPathPage() {
  const { profile, loading: profileLoading, error: profileError, reload: reloadProfile } = useMemberProfile();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setCourses(await loadPublishedCourses());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (profile) void load();
  }, [profile, load]);

  if (profileLoading) {
    return (
      <>
        <AppShell mode="member" />
        <main id="main-content" className="container-narrow">
          <div className="card" role="status" aria-busy="true">
            <div className="skel" style={{ width: "45%" }} />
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
      <main id="main-content" className="container-narrow">
        <div style={{ marginBottom: 16 }}>
          <Link href="/app/roadmap" className="text-link">
            <Glyph name="back" />
            <span>Explore courses</span>
          </Link>
        </div>

        <div className="page-header">
          <div>
            <h1>Your learning path</h1>
            <p className="muted">
              Published courses in a suggested sequence. Skip any step or switch courses at any time.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="card" role="status" aria-busy="true">
            <div className="skel" style={{ width: "60%" }} />
            <div className="skel" style={{ width: "80%" }} />
          </div>
        ) : error ? (
          <div className="empty-box" role="alert">
            <p>Could not load the course sequence.</p>
            <button type="button" className="btn-primary" onClick={() => void load()}>
              Try again
            </button>
          </div>
        ) : courses.length === 0 ? (
          <div className="empty-box" role="status">
            No published courses are available yet.
          </div>
        ) : (
          <div className="card" style={{ padding: 8 }}>
            {courses.map((course, index) => {
              const total = course.detail?.lessons?.length ?? 0;
              const completed = validCompletedCount(course.detail, course.progress);
              const isDone = total > 0 && completed >= total;
              const subtitle = total > 0
                ? `${completed} of ${total} lessons`
                : "Guided review sequence";
              return (
                <Link
                  key={`${course.module.slug}:${course.module.version ?? 1}`}
                  href={`/app/modules/${encodeURIComponent(course.module.slug)}`}
                  className="list-row"
                >
                  <span className={`list-row__num${isDone ? " done" : ""}`}>
                    <Glyph name={isDone ? "check" : "book"} />
                  </span>
                  <span className="list-row__grow">
                    {index + 1}. {courseTitle(course.module)}
                    <small>{subtitle}</small>
                  </span>
                  <Glyph name="next" />
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
