"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Glyph } from "@/components/BrandMark";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { CourseCard, loadCourse, type Course } from "@/components/AcademyCourses";
import { api } from "@/lib/api";
import type { CatalogPillarDto } from "@/lib/types";

export default function PillarDetailPage() {
  const { pillarSlug } = useParams<{ pillarSlug: string }>();
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();
  const [pillar, setPillar] = useState<CatalogPillarDto | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.catalog();
      const found = response.items.find((item) => item.slug === pillarSlug) ?? null;
      setPillar(found);
      if (found) {
        const published = found.modules.filter((m) => m.status === "published");
        setCourses(await Promise.all(published.map(loadCourse)));
      } else {
        setCourses([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load pillar.");
    } finally {
      setLoading(false);
    }
  }, [pillarSlug]);

  useEffect(() => {
    if (profile) void loadCatalog();
  }, [profile, loadCatalog]);

  if (meLoading) {
    return (
      <>
        <AppShell mode="member" />
        <main id="main-content" className="container">
          <div className="card">
            <div className="skel" style={{ width: "45%" }} />
          </div>
        </main>
      </>
    );
  }

  if (meError || !profile) {
    return <AuthRequiredState error={meError} onRetry={reloadMe} />;
  }

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container">
        <div style={{ marginBottom: 16 }}>
          <Link href="/app/roadmap" className="text-link">
            <Glyph name="back" />
            <span>Explore courses</span>
          </Link>
        </div>

        <div className="page-header">
          <div>
            <h1>{pillar ? pillar.title : "Pillar courses"}</h1>
            <p className="muted">Published courses in this subject area.</p>
          </div>
          <Link href="/app/roadmap" className="btn-secondary">
            All courses
          </Link>
        </div>

        {loading ? (
          <div className="academy-grid" role="status" aria-busy="true" aria-label="Loading pillar modules">
            <div className="card">
              <div className="skel" style={{ width: "55%" }} />
              <div className="skel" style={{ width: "75%" }} />
            </div>
          </div>
        ) : error ? (
          <div className="empty-box" role="alert">
            <p style={{ marginTop: 0 }}>Pillar modules could not be loaded. {error}</p>
            <button type="button" className="btn-secondary" onClick={() => void loadCatalog()}>
              Try again
            </button>
          </div>
        ) : !pillar ? (
          <div className="empty-box" role="status">
            Pillar <code className="mono">{pillarSlug}</code> is not yet published in the catalog.
          </div>
        ) : courses.length === 0 ? (
          <div className="empty-box" role="status">
            This pillar has no published courses yet. Check back later.
          </div>
        ) : (
          <div className="academy-grid">
            {courses.map((course) => (
              <CourseCard key={`${course.module.slug}:${course.module.version ?? 1}`} course={course} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
