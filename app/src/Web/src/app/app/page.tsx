"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import {
  CourseCard,
  courseTitle,
  loadPublishedCourses,
  validCompletedCount,
  type Course,
} from "@/components/AcademyCourses";
import { Glyph } from "@/components/BrandMark";
import { api } from "@/lib/api";
import type { DraftSummaryDto } from "@/lib/types";

function Week({ dates, loading }: { dates: string[] | null; loading: boolean }) {
  const [goal, setGoal] = useState(3);
  const [editing, setEditing] = useState(false);
  const now = new Date();
  const index = (now.getDay() + 6) % 7;
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now);
    date.setDate(now.getDate() - index + i);
    return {
      day: date.toLocaleDateString("en", { weekday: "long" }),
      done: Boolean(dates?.includes(date.toDateString())),
    };
  });
  const count = days.filter((d) => d.done).length;
  const pct = Math.min(100, (count / goal) * 100);

  return (
    <section className="card academy-week" aria-labelledby="weekly-goal-heading">
      <div className="academy-row">
        <h2 id="weekly-goal-heading">Weekly goal</h2>
        <button
          type="button"
          className="academy-week-edit"
          onClick={() => setEditing((prev) => !prev)}
        >
          <Glyph name="edit" />
          <span>{editing ? "Done" : "Edit"}</span>
        </button>
      </div>
      {editing ? (
        <div className="field" style={{ marginBottom: 0 }}>
          <label htmlFor="weekly-goal-select">Practice days this week</label>
          <select
            id="weekly-goal-select"
            value={goal}
            onChange={(e) => setGoal(Number(e.target.value))}
          >
            {days.map((d, i) => (
              <option key={d.day} value={i + 1}>
                {i + 1} {i === 0 ? "day" : "days"}
              </option>
            ))}
          </select>
          <p className="field-help">Session goal only — resets when you leave Home.</p>
        </div>
      ) : (
        <div>
          <strong>{dates ? count : "–"}</strong>{" "}
          <span className="muted">/ {goal} practice days</span>
          <div className="academy-meter" aria-hidden="true">
            <span style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}
      <div className="academy-row">
        {days.map((d, i) => (
          <span
            className="academy-day"
            key={d.day}
            aria-label={`${d.day}${d.done ? ", practised" : i === index ? ", today" : ""}`}
          >
            <span className={d.done ? "hit" : i === index ? "today" : ""}>
              {d.done ? <Glyph name="check" /> : i === index ? "•" : ""}
            </span>
            <span>{d.day[0]}</span>
          </span>
        ))}
      </div>
      <p className="small muted" style={{ margin: 0 }}>
        {loading
          ? "Loading activity…"
          : !dates
            ? "Activity is unavailable right now."
            : count >= goal
              ? "Your weekly goal is complete!"
              : "Submit a practice review to count a practice day."}
      </p>
    </section>
  );
}

export default function DashboardPage() {
  const { profile, loading, error, reload } = useMemberProfile();
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [dates, setDates] = useState<string[] | null>(null);
  const [datesLoading, setDatesLoading] = useState(true);
  const [latestDraft, setLatestDraft] = useState<DraftSummaryDto | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!profile) return;
    let live = true;
    setDatesLoading(true);

    void loadPublishedCourses(4)
      .then((visible) => {
        if (live) setCourses(visible);
      })
      .catch(() => {
        if (live) setFailed(true);
      });

    void api
      .progress()
      .then((r) => {
        if (live) setDates(r.attempts.map((a) => new Date(a.submittedAt).toDateString()));
      })
      .catch(() => {
        if (live) setDates(null);
      })
      .finally(() => {
        if (live) setDatesLoading(false);
      });

    void api
      .listDrafts()
      .then((page) => {
        if (live) setLatestDraft(page.items[0] ?? null);
      })
      .catch(() => {
        if (live) setLatestDraft(null);
      });

    return () => {
      live = false;
    };
  }, [profile]);

  if (loading) {
    return (
      <>
        <AppShell mode="member" />
        <main id="main-content" className="container">
          <div className="card" role="status" aria-busy="true">
            <div className="skel" style={{ width: "40%" }} />
            <div className="skel" style={{ width: "75%" }} />
          </div>
        </main>
      </>
    );
  }

  if (!profile || error) {
    return <AuthRequiredState error={error} onRetry={reload} />;
  }

  // Prioritize actual unfinished started work before a new course.
  const main =
    courses?.find((c) => {
      const done = validCompletedCount(c.detail, c.progress);
      const total = c.detail?.lessons?.length ?? 0;
      return done > 0 && done < total;
    }) ??
    courses?.find((c) => (c.detail?.lessons?.length ?? 0) > 0) ??
    courses?.[0];

  const lessons = main?.detail?.lessons ?? [];
  const completedCount = main ? validCompletedCount(main.detail, main.progress) : 0;
  const nextLesson = lessons.find((l) => !main?.progress?.completedLessonIds.includes(l.lessonId));
  const pct = lessons.length ? Math.round((100 * completedCount) / lessons.length) : 0;
  const heroHref = main
    ? `/app/modules/${encodeURIComponent(main.module.slug)}${nextLesson ? `?lesson=${encodeURIComponent(nextLesson.lessonId)}` : ""}`
    : "/app/roadmap";
  const others = courses?.filter((c) => c !== main) ?? [];

  const quickHref = latestDraft ? `/app/reviews/${encodeURIComponent(latestDraft.id)}` : "/app/exercises";
  const quickTitle = latestDraft ? "Resume your review" : "Review a code change";
  const quickSubtitle = latestDraft
    ? `Saved draft · ${latestDraft.contentStableId}`
    : "Daily Diff practice · 15–20 min";

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main className="container" id="main-content">
        <div className="page-header">
          <div>
            <h1>Welcome back!</h1>
            <p className="muted">Pick up where you left off or try something new.</p>
          </div>
        </div>

        <div className="academy-split">
          <section className="academy-hero" aria-labelledby="hero-course-title">
            <div>
              <span className="eyebrow">
                {completedCount > 0 && nextLesson ? "Continue learning" : "Explore courses"}
              </span>
              <h2 id="hero-course-title">
                {main ? courseTitle(main.module) : failed ? "Courses unavailable" : courses ? "Choose a course" : "Loading…"}
              </h2>
              {nextLesson ? (
                <p>
                  Lesson {nextLesson.order} · {nextLesson.title}
                </p>
              ) : lessons.length > 0 && completedCount === lessons.length ? (
                <p>All {lessons.length} lessons complete</p>
              ) : main ? (
                <p>Guided course and practice</p>
              ) : null}
              {lessons.length > 0 && main?.progress ? (
                <>
                  <div className="academy-row">
                    <span>
                      {completedCount} of {lessons.length} lessons
                    </span>
                    <b>{pct}%</b>
                  </div>
                  <div className="academy-meter" aria-hidden="true">
                    <span style={{ width: `${pct}%` }} />
                  </div>
                </>
              ) : null}
              <Link className="btn-primary" href={heroHref}>
                <span>
                  {!main
                    ? "View courses"
                    : completedCount === 0
                      ? "Start course"
                      : nextLesson
                        ? "Continue lesson"
                        : "Review course"}
                </span>
                <Glyph name="right" />
              </Link>
            </div>
          </section>

          <Week dates={dates} loading={datesLoading} />
        </div>

        {others.length > 0 ? (
          <>
            <div className="academy-row section-title">
              <h2>More to explore</h2>
              <Link className="text-link" href="/app/roadmap">
                <span>View all</span>
                <Glyph name="right" />
              </Link>
            </div>
            <div className="academy-grid">
              {others.map((c) => (
                <CourseCard key={`${c.module.slug}:${c.module.version ?? 1}`} course={c} />
              ))}
            </div>
          </>
        ) : null}

        <div className="academy-row section-title">
          <h2>Quick practice</h2>
        </div>
        <div className="card" style={{ padding: 6 }}>
          <Link className="list-row" href={quickHref}>
            <span className="list-row__num">
              <Glyph name="Practice" />
            </span>
            <span className="list-row__grow">
              {quickTitle}
              <small>{quickSubtitle}</small>
            </span>
            <Glyph name="next" />
          </Link>
        </div>
      </main>
    </>
  );
}
