"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/api";
import type { ModuleDetailDto } from "@/lib/types";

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

  const currentStep = lesson?.steps[activeStep] ?? null;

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
              <StatusPill tone="ok">{lesson.estimatedMinutes.join("–")} min</StatusPill>
              <StatusPill tone="lavender">{lesson.status}</StatusPill>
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
          <div className="grid-dash" style={{ alignItems: "start" }}>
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
