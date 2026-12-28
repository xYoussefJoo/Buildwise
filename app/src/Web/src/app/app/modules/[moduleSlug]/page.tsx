"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/api";
import type { ModuleDetailDto, ModuleProgressDto } from "@/lib/types";

function SequencedModule({ lesson, level, track }: { lesson: ModuleDetailDto; level?: string | null; track?: string | null }) {
  const router = useRouter();
  const search = useSearchParams();
  const moduleSlug = lesson.moduleSlug ?? lesson.slug;
  const items = useMemo(() => [...(lesson.lessons ?? [])].sort((a, b) => a.order - b.order), [lesson.lessons]);
  const requested = items.findIndex((item) => item.lessonId === search.get("lesson"));
  const [active, setActive] = useState(Math.max(0, requested));
  const [language, setLanguage] = useState<"typescript" | "csharp">("typescript");
  const [answer, setAnswer] = useState<"yes" | "no" | null>(null);
  const [progress, setProgress] = useState<ModuleProgressDto | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const current = items[active];
  const done = current ? Boolean(progress?.completedLessonIds.includes(current.lessonId)) : false;

  useEffect(() => {
    const index = items.findIndex((item) => item.lessonId === search.get("lesson"));
    if (index >= 0) setActive(index);
  }, [lesson.version, search, items]);

  useEffect(() => {
    if (!lesson.version || !moduleSlug) return;
    let activeRequest = true;
    api.moduleProgress(moduleSlug, lesson.version)
      .then((value) => {
        if (!activeRequest) return;
        setProgress(value);
        setProgressError(null);
        if (!search.get("lesson")) {
          const firstIncomplete = items.findIndex((item) => !value.completedLessonIds.includes(item.lessonId));
          if (firstIncomplete >= 0) setActive(firstIncomplete);
        }
      })
      .catch((error) => { if (activeRequest) setProgressError(error instanceof Error ? error.message : "Progress unavailable."); });
    return () => { activeRequest = false; };
  }, [moduleSlug, lesson.version, items, search]);

  if (items.length === 0 || !current) {
    return <div className="empty-box">This lesson has no published learning blocks yet.</div>;
  }

  function selectLesson(index: number) {
    const next = items[index];
    setActive(index);
    setAnswer(null);
    if (!moduleSlug) return;
    router.replace(`/app/modules/${encodeURIComponent(moduleSlug)}?lesson=${encodeURIComponent(next.lessonId)}`, { scroll: false });
  }

  async function completeAndContinue() {
    if (!lesson.version || !moduleSlug || !progress) return;
    try {
      const updated = await api.completeModuleLesson(moduleSlug, current.lessonId, lesson.version, true);
      setProgress(updated);
      setProgressError(null);
      const nextIncomplete = items.findIndex((item) => !updated.completedLessonIds.includes(item.lessonId));
      if (nextIncomplete >= 0) selectLesson(nextIncomplete);
    } catch (error) {
      setProgressError(error instanceof Error ? error.message : "Could not save lesson progress.");
    }
  }

  const languageKey = track === "dotnet" ? "csharp" : "typescript";
  const finalTrack = lesson.finalChallenge?.tracks[languageKey];
  const challengeLevel = level === "mid" ? "midVariant" : "juniorVariant";
  const finalVariant = finalTrack?.[challengeLevel];
  const exerciseReference = current.exerciseReference;
  const exerciseId = typeof exerciseReference === "string"
    ? exerciseReference
    : exerciseReference && "stableId" in exerciseReference
      ? exerciseReference.stableId
      : exerciseReference && track && (level === "junior" || level === "mid")
        ? exerciseReference[languageKey]?.[level]
        : null;

  async function startChallenge() {
    if (!lesson.finalChallenge) return;
    setStarting(true);
    setActionError(null);
    try {
      if (track !== "ts" && track !== "dotnet") throw new Error("Choose a supported track before starting this challenge.");
      if (!finalVariant) throw new Error("No challenge is available for the selected learner track and level.");
      const attempt = await api.createAttempt(finalVariant.stableId, finalVariant.version, finalVariant.type, {
        track,
        level: level === "mid" ? "mid" : "junior",
      });
      router.push(`/app/reviews/${attempt.id}`);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not start the final challenge.");
      setStarting(false);
    }
  }

  return (
    <div className="clean-course">
      <section className="card">
        <div className="page-header" style={{ marginBottom: 14 }}>
          <div>
            <p className="small muted" style={{ margin: 0 }}>Lesson {current.order} of {items.length}</p>
            <h2 style={{ margin: "4px 0" }}>{current.title}</h2>
          </div>
          <StatusPill tone={done ? "ok" : "lavender"}>{done ? "Completed" : "In progress"}</StatusPill>
        </div>
        <p><strong>Objective:</strong> {current.objective}</p>
        <nav className="clean-course__lessons" aria-label="Module lessons">
          {items.map((item, index) => (
            <button key={item.lessonId} type="button" className={index === active ? "btn-primary" : "btn-secondary"}
              aria-current={index === active ? "step" : undefined} onClick={() => selectLesson(index)}>
              {item.order}. {item.title}{progress?.completedLessonIds.includes(item.lessonId) ? " · Completed" : ""}
            </button>
          ))}
        </nav>
        {current.blocks.map((block, index) => (
          <article className="card-subtle" key={`${current.lessonId}-${index}`}>
            {block.kind === "diagram" ? <><p>{block.text}</p><p className="mono small">{block.diagramText}</p></> : <p>{block.text}</p>}
          </article>
        ))}
        <section aria-labelledby="clean-example">
          <h3 id="clean-example">Worked example</h3>
          <p>{current.example.scenario}</p>
          <div className="clean-course__language" role="group" aria-label="Example language">
            <button type="button" className={language === "typescript" ? "btn-primary" : "btn-secondary"} aria-pressed={language === "typescript"} onClick={() => setLanguage("typescript")}>TypeScript</button>
            <button type="button" className={language === "csharp" ? "btn-primary" : "btn-secondary"} aria-pressed={language === "csharp"} onClick={() => setLanguage("csharp")}>C#</button>
          </div>
          <pre className="clean-course__code"><code>{current.example[language]}</code></pre>
        </section>
        <aside className="card-subtle"><h3>Trade-off</h3><p>{current.tradeoff}</p></aside>
        <section className="card-subtle" aria-labelledby="clean-check">
          <h3 id="clean-check">Check your understanding</h3>
          <p>{current.check.question}</p>
          <div className="clean-course__language">
            <button type="button" className={answer === "yes" ? "btn-primary" : "btn-secondary"} aria-pressed={answer === "yes"} onClick={() => setAnswer("yes")}>This is a behavior risk</button>
            <button type="button" className={answer === "no" ? "btn-primary" : "btn-secondary"} aria-pressed={answer === "no"} onClick={() => setAnswer("no")}>This is a preference</button>
          </div>
          {answer && <p role="status"><strong>Feedback:</strong> {current.check.feedback}</p>}
        </section>
        {progressError && <Banner tone="danger" title="Progress not saved">{progressError}</Banner>}
        {!progress && !progressError && <div className="small muted" role="status">Restoring lesson progress…</div>}
        {!(progress?.completedLessonIds.includes(current.lessonId)) && <button type="button" className="btn-primary" onClick={() => void completeAndContinue()} disabled={answer === null || !progress}>
          Complete lesson
        </button>}
        {progress?.completedLessonIds.length === items.length && lesson.finalChallenge && finalVariant && (
          <aside className="card-subtle" aria-label="Final review challenge">
            <h3>Practical code review challenge</h3>
            <p>{lesson.finalChallenge.brief}</p>
            <p><strong>Your challenge:</strong> {finalVariant.brief}</p>
            <p className="small muted">Review file <code>{finalTrack?.file}</code> in {finalTrack?.language === "csharp" ? "C#" : "TypeScript"}.</p>
            {actionError && <Banner tone="danger" title="Challenge unavailable">{actionError}</Banner>}
            <button className="btn-primary" type="button" disabled={starting} onClick={() => void startChallenge()}>
              {starting ? "Opening…" : "Open final challenge"}
            </button>
          </aside>
        )}
        {exerciseId && (
          <p><Link className="btn-secondary" href={`/app/exercises?exercise=${encodeURIComponent(exerciseId)}`}>Practice this lesson</Link></p>
        )}
        <p className="small muted" aria-live="polite">Lesson position is kept in this page URL. Completed lessons are saved to your learning progress.</p>
      </section>
    </div>
  );
}

export default function VisualLessonPage() {
  const { moduleSlug } = useParams<{ moduleSlug: string }>();
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();
  const [lesson, setLesson] = useState<ModuleDetailDto | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setLoading(true);
    api
      .moduleDetail(moduleSlug)
      .then((res) => {
        setLesson(res);
        setActiveStep(0);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Module unavailable.");
      })
      .finally(() => setLoading(false));
  }, [profile, moduleSlug]);

  if (meLoading) {
    return (
      <>
        <AppShell mode="member" />
        <main id="main-content" className="container">
          <div className="card">
            <div className="skel" style={{ width: "50%" }} />
          </div>
        </main>
      </>
    );
  }

  if (meError || !profile) {
    return <AuthRequiredState error={meError} onRetry={reloadMe} />;
  }

  const currentStep = lesson?.steps?.[activeStep] ?? null;

  function toggleStepDone(idx: number) {
    setCompletedSteps((prev) => (prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]));
  }

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container">
        <div className="page-header">
          <div>
            <div className="small muted" style={{ marginBottom: 4 }}>
              <Link href="/app/roadmap" style={{ color: "var(--bw-ink-700)" }}>
                Roadmap
              </Link>{" "}
              / <span className="mono">{moduleSlug}</span>
            </div>
            <h1>{lesson ? lesson.title : "Visual Lesson"}</h1>
          </div>
          {lesson ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <StatusPill tone="ok">{Array.isArray(lesson.estimatedMinutes) ? lesson.estimatedMinutes.join("–") : lesson.estimatedMinutes} min</StatusPill>
              <StatusPill tone="lavender">{lesson.status ?? "published"}</StatusPill>
            </div>
          ) : null}
        </div>

        {error ? (
          <Banner tone="danger" title="Lesson unavailable">
            {error}
          </Banner>
        ) : null}

        {loading ? (
          <div className="card">
            <div className="skel" style={{ width: "60%" }} />
            <div className="skel" style={{ width: "90%" }} />
          </div>
        ) : !lesson ? (
          <div className="empty-box">
            This module is not available yet. Return to the{" "}
            <Link href="/app/roadmap" style={{ fontWeight: 700 }}>
              Roadmap
            </Link>
            .
          </div>
        ) : (
          lesson.lessons?.length ? <SequencedModule lesson={lesson} level={profile.level} track={profile.track} /> : <div className="grid-dash" style={{ alignItems: "start" }}>
            <section style={{ display: "grid", gap: 16 }}>
              <article className="card" aria-labelledby="flow-diagram-head">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                    marginBottom: 14,
                  }}
                >
                  <h2 id="flow-diagram-head">Interactive Review Sequence</h2>
                  <span className="pill pill-lavender">SVG Diagram + Text Alternative</span>
                </div>

                {/* Original interactive 4-step SVG diagram */}
                <svg
                  viewBox="0 0 680 120"
                  width="100%"
                  height="120"
                  role="img"
                  aria-label="Four-step senior review flow: 1 Infer intent, 2 Trace behavior, 3 Prioritize risk, 4 Propose a test"
                  style={{ marginBottom: 14, background: "var(--bw-surface-canvas)", borderRadius: 10 }}
                >
                  {lesson.steps.map((step, idx) => {
                    const x = 16 + idx * 166;
                    const isActive = idx === activeStep;
                    const isDone = completedSteps.includes(idx);
                    return (
                      <g key={step.title}>
                        {idx > 0 ? (
                          <line
                            x1={x - 18}
                            y1="60"
                            x2={x}
                            y2="60"
                            stroke="#5B6270"
                            strokeWidth="2"
                          />
                        ) : null}
                        <rect
                          x={x}
                          y="20"
                          width="148"
                          height="80"
                          rx="10"
                          fill={isActive ? "#111317" : isDone ? "#E6FAF0" : "#FFFFFF"}
                          stroke={isActive ? "#22E58B" : isDone ? "#085C35" : "#BDBDB5"}
                          strokeWidth={isActive ? "2.5" : "1.5"}
                        />
                        <text
                          x={x + 14}
                          y="45"
                          fontSize="11"
                          fontWeight="700"
                          fill={isActive ? "#22E58B" : "#5B6270"}
                        >
                          STEP {idx + 1}
                        </text>
                        <text
                          x={x + 14}
                          y="68"
                          fontSize="13.5"
                          fontWeight="700"
                          fill={isActive ? "#FFFFFF" : "#111317"}
                        >
                          {step.title}
                        </text>
                        <text
                          x={x + 14}
                          y="87"
                          fontSize="11"
                          fill={isActive ? "#D1D5DB" : "#4B5260"}
                        >
                          {isDone ? "Checked" : "Inspect"}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }} role="tablist" aria-label="Lesson steps">
                  {lesson.steps.map((step, idx) => (
                    <button
                      key={step.title}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeStep}
                      className={idx === activeStep ? "btn-primary" : "btn-secondary"}
                      onClick={() => setActiveStep(idx)}
                    >
                      {idx + 1}. {step.title}
                    </button>
                  ))}
                </div>

                {currentStep ? (
                  <div className="card-subtle" role="tabpanel" aria-label={currentStep.title}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                        marginBottom: 8,
                      }}
                    >
                      <h3>
                        Step {activeStep + 1}: {currentStep.title}
                      </h3>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => toggleStepDone(activeStep)}
                      >
                        {completedSteps.includes(activeStep) ? "Marked Checked" : "Mark Step Checked"}
                      </button>
                    </div>
                    <p style={{ marginTop: 0, marginBottom: 8 }}>
                      <strong>Question:</strong> {currentStep.prompt}
                    </p>
                    <p style={{ marginTop: 0, marginBottom: 10 }}>{currentStep.explanation}</p>
                    <div
                      style={{
                        padding: "10px 12px",
                        background: "#FFFFFF",
                        border: "1px solid var(--bw-border-subtle)",
                        borderRadius: 6,
                      }}
                    >
                      <span className="small muted" style={{ display: "block", marginBottom: 2 }}>
                        Diagram Text Alternative
                      </span>
                      <code className="mono small">{currentStep.diagramText}</code>
                    </div>
                  </div>
                ) : null}
              </article>

              <article className="card" aria-labelledby="example-comment-head">
                <h2 id="example-comment-head" style={{ marginBottom: 8 }}>
                  Model Review Comment
                </h2>
                <blockquote
                  style={{
                    margin: "0 0 12px",
                    padding: "12px 14px",
                    background: "var(--bw-electric-tint)",
                    borderLeft: "4px solid var(--bw-electric-text)",
                    borderRadius: 6,
                  }}
                >
                  {lesson.exampleComment}
                </blockquote>
                <p className="small muted" style={{ margin: 0 }}>
                  <strong>Self-reflection prompt:</strong> {lesson.reflection}
                </p>
              </article>
            </section>

            <aside style={{ display: "grid", gap: 16 }}>
              <section className="card" aria-labelledby="prereq-head">
                <h2 id="prereq-head" style={{ marginBottom: 10 }}>
                  Prerequisites &amp; Objectives
                </h2>
                <h3 className="small muted" style={{ textTransform: "uppercase", marginBottom: 6 }}>
                  Prerequisites
                </h3>
                <ul style={{ marginTop: 0, marginBottom: 14, paddingLeft: 18 }}>
                  {lesson.prerequisites.map((p) => (
                    <li key={p} className="small">
                      {p}
                    </li>
                  ))}
                </ul>
                <h3 className="small muted" style={{ textTransform: "uppercase", marginBottom: 6 }}>
                  Learning Objectives
                </h3>
                <ul style={{ marginTop: 0, marginBottom: 16, paddingLeft: 18 }}>
                  {lesson.objectives.map((o) => (
                    <li key={o} className="small">
                      {o}
                    </li>
                  ))}
                </ul>

                <div style={{ display: "grid", gap: 8 }}>
                  <Link href="/app/exercises" className="btn-primary">
                    Practice Daily Diff Exercises
                  </Link>
                  <Link href="/app" className="btn-secondary">
                    Back to Dashboard
                  </Link>
                </div>
              </section>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}
