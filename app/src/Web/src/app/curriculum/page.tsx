"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Glyph } from "@/components/BrandMark";
import { courseArtwork, courseCategory, courseTitle } from "@/components/AcademyCourses";
import { api } from "@/lib/api";
import type { CatalogModuleDto } from "@/lib/types";

function descriptionFor(module: CatalogModuleDto) {
  if (module.slug === "clean-code") {
    return "Learn to write clear, dependable code and explain the trade-offs behind your choices.";
  }
  if (module.slug === "how-senior-engineers-review-code") {
    return "Practice reading a change, finding behavior risks, and suggesting a useful test.";
  }
  return `Learn and practice ${module.title.toLowerCase()} step by step.`;
}

export default function CurriculumPage() {
  const [courses, setCourses] = useState<CatalogModuleDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  async function load() {
    setLoading(true);
    setError(false);
    try {
      const catalog = await api.catalog();
      const modules = catalog.items
        .flatMap((pillar) => pillar.modules)
        .filter((module) => module.status === "published");
      setCourses([...new Map(modules.map((module) => [`${module.slug}:${module.version ?? 1}`, module])).values()]);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <>
      <AppShell mode="public" />
      <main id="main-content" className="container">
        <div className="page-header">
          <div>
            <h1>Published courses</h1>
            <p className="muted">Choose a course and learn at your own pace.</p>
          </div>
          <Link href="/sign-up" className="btn-primary">
            Create account
          </Link>
        </div>

        {loading ? (
          <div className="academy-grid" role="status" aria-busy="true" aria-label="Loading courses">
            <div className="card">
              <div className="skel" style={{ width: "55%" }} />
              <div className="skel" style={{ width: "85%" }} />
            </div>
            <div className="card">
              <div className="skel" style={{ width: "60%" }} />
              <div className="skel" style={{ width: "80%" }} />
            </div>
          </div>
        ) : error ? (
          <div className="empty-box" role="alert">
            <p>Published courses couldn’t load. Try again in a moment.</p>
            <button className="btn-secondary" type="button" onClick={() => void load()}>
              Try again
            </button>
          </div>
        ) : courses.length === 0 ? (
          <div className="empty-box" role="status">
            No published courses are available right now.
          </div>
        ) : (
          <section className="academy-grid" aria-label="Available courses">
            {courses.map((course) => (
              <article className="card course-card" key={`${course.slug}:${course.version ?? 1}`}>
                <Image
                  src={courseArtwork(course)}
                  alt=""
                  aria-hidden="true"
                  className="course-art"
                  width={360}
                  height={135}
                  unoptimized
                />
                <div>
                  <span className="eyebrow">{courseCategory(course)}</span>
                  <h2>{courseTitle(course)}</h2>
                  <p className="course-card__description">{descriptionFor(course)}</p>
                </div>
                <div className="course-card__footer">
                  <span className="small muted">Published course</span>
                  <Link
                    className="btn-primary"
                    href={`/sign-in?returnTo=${encodeURIComponent(`/app/modules/${course.slug}`)}`}
                  >
                    <span>Sign in to start</span>
                    <Glyph name="right" />
                  </Link>
                </div>
              </article>
            ))}
          </section>
        )}

        <section className="card-subtle" style={{ marginTop: 28 }} aria-labelledby="planned-heading">
          <h2 id="planned-heading" style={{ fontSize: 18, marginBottom: 6 }}>
            More topics are in development
          </h2>
          <p className="muted" style={{ margin: 0 }}>
            Only published courses appear above. Planned learning topics aren’t open for study yet.
          </p>
        </section>
      </main>
    </>
  );
}
