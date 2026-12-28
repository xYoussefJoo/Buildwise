"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { Glyph } from "@/components/BrandMark";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { courseTitle } from "@/components/AcademyCourses";
import { api } from "@/lib/api";
import type { Level, ModuleDetailDto, ModuleProgressDto, Track } from "@/lib/types";

function normalizeAttemptKind(kind: string): string {
  return kind.trim().replace(/[\s_-]/g, "").toLowerCase();
}

function SequencedModule({
  lesson,
  level,
  track,
}: {
  lesson: ModuleDetailDto;
  level?: string | null;
  track?: string | null;
}) {
  const router = useRouter();
  const search = useSearchParams();
  const moduleSlug = lesson.moduleSlug ?? lesson.slug;
  const items = useMemo(() => [...(lesson.lessons ?? [])].sort((a, b) => a.order - b.order), [lesson.lessons]);
  const requested = items.findIndex((item) => item.lessonId === search.get("lesson"));

  const [active, setActive] = useState(Math.max(0, requested));
  const [language, setLanguage] = useState<"typescript" | "csharp">(track === "dotnet" ? "csharp" : "typescript");
  const [answerShown, setAnswerShown] = useState(false);
  const [orderAmount, setOrderAmount] = useState(100);
  const [progress, setProgress] = useState<ModuleProgressDto | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [progressRetry, setProgressRetry] = useState(0);
  const [completingLesson, setCompletingLesson] = useState(false);
  const completingLessonRef = useRef(false);
  const [starting, setStarting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [preferencePrompt, setPreferencePrompt] = useState(false);
  const [challengeTrack, setChallengeTrack] = useState<Track | "">(track === "ts" || track === "dotnet" ? track : "");
  const [challengeLevel, setChallengeLevel] = useState<Level | "">(level === "junior" || level === "mid" ? level : "");
  const [savingPreferences, setSavingPreferences] = useState(false);

  const drawerRef = useRef<HTMLDialogElement>(null);
  const mobileDrawerTriggerRef = useRef<HTMLButtonElement>(null);

  const current = items[active];
  const done = current ? Boolean(progress?.completedLessonIds.includes(current.lessonId)) : false;

  useEffect(() => {
    const index = items.findIndex((item) => item.lessonId === search.get("lesson"));
    if (index >= 0) setActive(index);
  }, [lesson.version, search, items]);

  useEffect(() => {
    if (!lesson.version || !moduleSlug) return;
    let activeRequest = true;
    setProgress(null);
    setProgressError(null);
    api
      .moduleProgress(moduleSlug, lesson.version)
      .then((value) => {
        if (!activeRequest) return;
        setProgress(value);
        setProgressError(null);
        if (!search.get("lesson")) {
          const firstIncomplete = items.findIndex((item) => !value.completedLessonIds.includes(item.lessonId));
          if (firstIncomplete >= 0) setActive(firstIncomplete);
        }
      })
      .catch((error) => {
        if (activeRequest) setProgressError(error instanceof Error ? error.message : "Progress unavailable.");
      });
    return () => {
      activeRequest = false;
    };
  }, [moduleSlug, lesson.version, items, search, progressRetry]);

  if (items.length === 0 || !current) {
    return <div className="empty-box">This lesson has no published learning blocks yet.</div>;
  }

  function selectLesson(index: number) {
    const next = items[index];
    setActive(index);
    setAnswerShown(false);
    if (drawerRef.current?.open) {
      drawerRef.current.close();
      mobileDrawerTriggerRef.current?.focus();
    }
    if (!moduleSlug) return;
    router.replace(`/app/modules/${encodeURIComponent(moduleSlug)}?lesson=${encodeURIComponent(next.lessonId)}`, {
      scroll: false,
    });
  }

  async function completeAndContinue() {
    if (!lesson.version || !moduleSlug || !progress || completingLessonRef.current) return;
    completingLessonRef.current = true;
    setCompletingLesson(true);
    try {
      const updated = await api.completeModuleLesson(moduleSlug, current.lessonId, lesson.version, true);
      setProgress(updated);
      setProgressError(null);
      const nextIncomplete = items.findIndex((item) => !updated.completedLessonIds.includes(item.lessonId));
      if (nextIncomplete >= 0) selectLesson(nextIncomplete);
    } catch (error) {
      setProgressError(error instanceof Error ? error.message : "Could not save lesson progress.");
    } finally {
      completingLessonRef.current = false;
      setCompletingLesson(false);
    }
  }

  const languageKey = track === "dotnet" ? "csharp" : "typescript";
  const finalTrack = lesson.finalChallenge?.tracks[languageKey];
  const finalVariantKey = level === "mid" ? "midVariant" : "juniorVariant";
  const finalVariant = finalTrack?.[finalVariantKey];
  const exerciseReference = current.exerciseReference;
  const exerciseId =
    typeof exerciseReference === "string"
      ? exerciseReference
      : exerciseReference && "stableId" in exerciseReference
        ? exerciseReference.stableId
        : exerciseReference && track && (level === "junior" || level === "mid")
          ? exerciseReference[languageKey]?.[level]
          : null;

  async function openChallenge(selectedTrack: Track, selectedLevel: Level) {
    if (!lesson.finalChallenge) return;
    setStarting(true);
    setActionError(null);
    try {
      const selectedLanguage = selectedTrack === "dotnet" ? "csharp" : "typescript";
      const selectedTrackData = lesson.finalChallenge.tracks[selectedLanguage];
      const variant = selectedTrackData?.[selectedLevel === "mid" ? "midVariant" : "juniorVariant"];
      if (!variant) throw new Error("This challenge is not available for those preferences yet.");
      let cursor: string | null = null;
      let matchingDraftId: string | null = null;
      do {
        const page = await api.listDrafts(cursor);
        const matchingDraft = page.items.find(
          (draft) =>
            draft.contentStableId === variant.stableId &&
            draft.contentVersion === variant.version &&
            normalizeAttemptKind(draft.kind) === normalizeAttemptKind(variant.type),
        );
        if (matchingDraft) {
          matchingDraftId = matchingDraft.id;
          break;
        }
        cursor = page.hasMore ? page.nextCursor : null;
      } while (cursor);

      if (matchingDraftId) {
        router.push(`/app/reviews/${matchingDraftId}`);
        return;
      }

      const attempt = await api.createAttempt(variant.stableId, variant.version, variant.type, {
        track: selectedTrack,
        level: selectedLevel,
      });
      router.push(`/app/reviews/${attempt.id}`);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not start the final challenge.");
      setStarting(false);
    }
  }

  async function startChallenge() {
    if (
      (challengeTrack !== "ts" && challengeTrack !== "dotnet") ||
      (challengeLevel !== "junior" && challengeLevel !== "mid")
    ) {
      setPreferencePrompt(true);
      return;
    }
    await openChallenge(challengeTrack, challengeLevel);
  }

  async function savePreferencesAndContinue(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      (challengeTrack !== "ts" && challengeTrack !== "dotnet") ||
      (challengeLevel !== "junior" && challengeLevel !== "mid")
    ) {
      return;
    }
    setSavingPreferences(true);
    setActionError(null);
    try {
      await api.updatePreferences({ track: challengeTrack, level: challengeLevel });
      setPreferencePrompt(false);
      await openChallenge(challengeTrack, challengeLevel);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Couldn't save those preferences. Try again.");
    } finally {
      setSavingPreferences(false);
    }
  }

  const completedCount = progress?.completedLessonIds.filter((id) => items.some((it) => it.lessonId === id)).length ?? 0;
  const pct = Math.round((completedCount / items.length) * 100);
  const discountedTotal = (orderAmount * (orderAmount >= 100 ? 0.9 : 1)).toFixed(2);
  const showDiscountSimulator = moduleSlug === "clean-code";

  const outlineButtons = (
    <nav className="clean-course__lessons" aria-label="Module lessons" style={{ display: "grid", gap: 4 }}>
      {items.map((item, index) => {
        const isItemDone = Boolean(progress?.completedLessonIds.includes(item.lessonId));
        return (
          <button
            key={item.lessonId}
            type="button"
            className={`list-row${index === active ? " active" : ""}`}
            aria-current={index === active ? "step" : undefined}
            onClick={() => selectLesson(index)}
          >
            <span className={`list-row__num${isItemDone ? " done" : ""}`}>
              {isItemDone ? <Glyph name="check" /> : item.order}
            </span>
            <span className="list-row__grow">
              {item.title}
              {isItemDone ? <span className="sr-only"> · Completed</span> : null}
            </span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="lesson-layout">
      <aside className="card lesson-outline" aria-label="Course outline">
        <div style={{ padding: "8px 10px 10px" }}>
          <div className="academy-row">
            <strong>Course outline</strong>
            <span className="small muted">{completedCount}/{items.length}</span>
          </div>
          <div className="academy-meter" aria-hidden="true">
            <span style={{ width: `${pct}%` }} />
          </div>
        </div>
        {outlineButtons}
      </aside>

      <article className="card lesson-article">
        <div className="academy-row" style={{ flexWrap: "wrap" }}>
          <span className="eyebrow" style={{ margin: 0 }}>
            Lesson {current.order} of {items.length}
          </span>
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <StatusPill tone={done ? "ok" : "lavender"}>{done ? "Completed" : "In progress"}</StatusPill>
            <button
              ref={mobileDrawerTriggerRef}
              type="button"
              className="btn-secondary lesson-mobile-trigger"
              onClick={() => drawerRef.current?.showModal()}
            >
              <Glyph name="list" />
              <span>Lessons</span>
            </button>
          </div>
        </div>

        <h2 style={{ fontSize: "clamp(24px, 2.5vw, 30px)" }}>{current.title}</h2>
        <p style={{ margin: 0 }}>
          <strong>Objective:</strong> {current.objective}
        </p>

        {current.blocks.map((block, index) => (
          <div className="card-subtle" key={`${current.lessonId}-${index}`}>
            {block.kind === "diagram" ? (
              <>
                <p style={{ margin: "0 0 8px" }}>{block.text}</p>
                <p className="mono small" style={{ margin: 0 }}>{block.diagramText}</p>
              </>
            ) : (
              <p style={{ margin: 0 }}>{block.text}</p>
            )}
          </div>
        ))}

        <section aria-labelledby="clean-example" style={{ display: "grid", gap: 12 }}>
          <div className="academy-row" style={{ flexWrap: "wrap" }}>
            <div>
              <h3 id="clean-example">Worked example</h3>
              <p className="small muted" style={{ margin: "4px 0 0" }}>{current.example.scenario}</p>
            </div>
            <div className="clean-course__language" role="group" aria-label="Example language">
              <button
                type="button"
                className={`chip${language === "typescript" ? " on" : ""}`}
                aria-pressed={language === "typescript"}
                onClick={() => setLanguage("typescript")}
              >
                TypeScript
              </button>
              <button
                type="button"
                className={`chip${language === "csharp" ? " on" : ""}`}
                aria-pressed={language === "csharp"}
                onClick={() => setLanguage("csharp")}
              >
                C#
              </button>
            </div>
          </div>
          <pre className="clean-course__code">
            <code>{current.example[language]}</code>
          </pre>
        </section>

        {showDiscountSimulator ? (
          <div className="tip-box">
            <label htmlFor="order-amount-slider" style={{ display: "block", fontWeight: 600, fontSize: 14 }}>
              Try an order amount
              <input
                id="order-amount-slider"
                type="range"
                min={90}
                max={110}
                value={orderAmount}
                onChange={(e) => setOrderAmount(Number(e.target.value))}
                style={{ width: "100%", marginTop: 8, minHeight: 28 }}
              />
            </label>
            <strong className="tabular">
              ${orderAmount} → ${discountedTotal}
            </strong>
            <span className="small muted" style={{ marginLeft: 10 }}>
              {orderAmount >= 100 ? "10% loyalty discount applied" : "Below $100 threshold"}
            </span>
          </div>
        ) : null}

        <aside className="card-subtle">
          <h3 style={{ marginBottom: 4 }}>Trade-off</h3>
          <p style={{ margin: 0 }}>{current.tradeoff}</p>
        </aside>

        <section className="card-subtle" aria-labelledby="clean-check" style={{ display: "grid", gap: 12 }}>
          <h3 id="clean-check">Quick check</h3>
          <p style={{ margin: 0 }}>{current.check.question}</p>
          <div className="clean-course__language">
            <button
              type="button"
              className={answerShown ? "btn-primary" : "btn-secondary"}
              aria-expanded={answerShown}
              onClick={() => setAnswerShown(true)}
            >
              Show feedback
            </button>
          </div>
          {answerShown ? (
            <p role="status" style={{ margin: 0 }}>
              <strong>Feedback:</strong> {current.check.feedback}
            </p>
          ) : null}
        </section>

        {progressError ? (
          <div>
            <Banner tone="danger" title="Progress not saved">
              {progressError}
            </Banner>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setProgressRetry((attempt) => attempt + 1)}
            >
              Retry progress sync
            </button>
          </div>
        ) : null}

        {!progress && !progressError ? (
          <div className="small muted" role="status">
            Restoring lesson progress…
          </div>
        ) : null}

        <div className="academy-row" style={{ flexWrap: "wrap", paddingTop: 4 }}>
          {active > 0 ? (
            <button type="button" className="btn-secondary" onClick={() => selectLesson(active - 1)}>
              <Glyph name="back" />
              <span>Previous</span>
            </button>
          ) : (
            <span />
          )}

          {!done ? (
            <button
              type="button"
              className="btn-primary"
              onClick={() => void completeAndContinue()}
              disabled={!answerShown || !progress || completingLesson}
            >
              <span>{completingLesson ? "Saving progress…" : "Complete lesson"}</span>
              <Glyph name="right" />
            </button>
          ) : active + 1 < items.length ? (
            <button type="button" className="btn-primary" onClick={() => selectLesson(active + 1)}>
              <span>Next lesson</span>
              <Glyph name="right" />
            </button>
          ) : null}
        </div>

        {progress?.completedLessonIds.length === items.length && lesson.finalChallenge ? (
          <aside className="tip-box" aria-label="Final review challenge" style={{ display: "grid", gap: 10 }}>
            <h3 style={{ margin: 0 }}>All lessons complete · practical code review challenge</h3>
            <p>{lesson.finalChallenge.brief}</p>
            {track && level && finalVariant ? (
              <p>
                <strong>Your challenge:</strong> {finalVariant.brief}
              </p>
            ) : (
              <p>Choose your language and experience level to open a matching challenge.</p>
            )}
            {track && level && finalTrack && finalVariant ? (
              <p className="small muted">
                Review file <code className="mono">{finalTrack.file}</code> in{" "}
                {finalTrack.language === "csharp" ? "C#" : "TypeScript"}.
              </p>
            ) : null}
            <p className="small muted">
              Lesson completion is saved separately. Starting this challenge resumes a matching saved draft before
              opening a new review.
            </p>
            {actionError ? (
              <Banner tone="danger" title="Challenge unavailable">
                {actionError}
              </Banner>
            ) : null}
            {preferencePrompt ? (
              <form
                className="preferences-prompt"
                onSubmit={savePreferencesAndContinue}
                aria-labelledby="challenge-preferences-title"
              >
                <h4 id="challenge-preferences-title" style={{ margin: "0 0 6px" }}>
                  Choose learning preferences
                </h4>
                <p className="small muted" style={{ margin: "0 0 12px" }}>
                  These choices select a matching challenge. You can change them later.
                </p>
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="challenge-track">Language</label>
                    <select
                      id="challenge-track"
                      required
                      value={challengeTrack}
                      onChange={(event) => setChallengeTrack(event.target.value as Track | "")}
                    >
                      <option value="">Choose a language</option>
                      <option value="ts">TypeScript</option>
                      <option value="dotnet">C#</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="challenge-level">Experience level</label>
                    <select
                      id="challenge-level"
                      required
                      value={challengeLevel}
                      onChange={(event) => setChallengeLevel(event.target.value as Level | "")}
                    >
                      <option value="">Choose a level</option>
                      <option value="junior">Junior</option>
                      <option value="mid">Mid</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn-primary" type="submit" disabled={savingPreferences || starting}>
                    {savingPreferences || starting ? "Please wait…" : "Save preferences and continue"}
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => setPreferencePrompt(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <div>
                <button
                  className="btn-primary"
                  type="button"
                  disabled={starting}
                  onClick={() => void startChallenge()}
                >
                  <span>{starting ? "Opening…" : "Open final challenge"}</span>
                  <Glyph name="right" />
                </button>
              </div>
            )}
          </aside>
        ) : null}

        {progress?.completedLessonIds.length === items.length && !lesson.finalChallenge ? (
          <p className="card-subtle" role="status" style={{ margin: 0 }}>
            All published lessons in this module are complete.
          </p>
        ) : null}

        {exerciseId ? (
          <p style={{ margin: 0 }}>
            <Link className="btn-secondary" href={`/app/exercises?exercise=${encodeURIComponent(exerciseId)}`}>
              Practice this lesson
            </Link>
          </p>
        ) : null}

        <p className="small muted" style={{ margin: 0 }} aria-live="polite">
          Lesson position is kept in this page URL. Completed lessons are saved to your learning progress.
        </p>
      </article>

      <dialog ref={drawerRef} className="academy-dialog" aria-labelledby="drawer-lessons-title">
        <div className="academy-row" style={{ marginBottom: 14 }}>
          <h2 id="drawer-lessons-title" style={{ fontSize: 20 }}>
            Lessons
          </h2>
          <button
            type="button"
            aria-label="Close"
            className="theme-toggle"
            onClick={() => {
              drawerRef.current?.close();
              mobileDrawerTriggerRef.current?.focus();
            }}
          >
            <Glyph name="close" />
          </button>
        </div>
        <nav aria-label="Mobile course lessons" style={{ display: "grid", gap: 4 }}>
          {items.map((item, index) => {
            const isItemDone = Boolean(progress?.completedLessonIds.includes(item.lessonId));
            return (
              <button
                key={item.lessonId}
                type="button"
                className={`list-row${index === active ? " active" : ""}`}
                onClick={() => selectLesson(index)}
              >
                <span className={`list-row__num${isItemDone ? " done" : ""}`}>
                  {isItemDone ? <Glyph name="check" /> : item.order}
                </span>
                <span className="list-row__grow">{item.title}</span>
              </button>
            );
          })}
        </nav>
      </dialog>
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

  const loadLesson = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.moduleDetail(moduleSlug);
      setLesson(response);
      setActiveStep(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Module unavailable.");
    } finally {
      setLoading(false);
    }
  }, [moduleSlug]);

  useEffect(() => {
    if (profile) void loadLesson();
  }, [profile, loadLesson]);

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
        <div style={{ marginBottom: 16 }}>
          <Link href="/app/roadmap" className="text-link">
            <Glyph name="back" />
            <span>Explore courses</span>
          </Link>
        </div>

        <div className="page-header">
          <div>
            <h1>{lesson ? courseTitle({ slug: moduleSlug, title: lesson.title, status: lesson.status ?? "published" }) : "Course lesson"}</h1>
            {lesson?.title && lesson.title !== courseTitle({ slug: moduleSlug, title: lesson.title, status: lesson.status ?? "published" }) ? (
              <p className="muted">{lesson.title}</p>
            ) : null}
          </div>
          {lesson ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <StatusPill tone="ok">
                {Array.isArray(lesson.estimatedMinutes) ? lesson.estimatedMinutes.join("–") : lesson.estimatedMinutes} min
              </StatusPill>
              <StatusPill tone="lavender">{lesson.status ?? "published"}</StatusPill>
            </div>
          ) : null}
        </div>

        {error ? (
          <div>
            <Banner tone="danger" title="Lesson unavailable">
              {error}
            </Banner>
            <button type="button" className="btn-secondary" onClick={() => void loadLesson()}>
              Try again
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="card">
            <div className="skel" style={{ width: "60%" }} />
            <div className="skel" style={{ width: "90%" }} />
          </div>
        ) : !lesson ? (
          <div className="empty-box">
            This module is not available yet. Return to{" "}
            <Link href="/app/roadmap" style={{ fontWeight: 700 }}>
              Explore courses
            </Link>
            .
          </div>
        ) : lesson.lessons?.length ? (
          <SequencedModule lesson={lesson} level={profile.level} track={profile.track} />
        ) : (
          <div className="lesson-layout">
            <aside className="card lesson-outline" aria-label="Lesson steps">
              <div style={{ padding: "8px 10px 10px" }}>
                <strong>Review sequence</strong>
                <div className="academy-meter" aria-hidden="true">
                  <span style={{ width: `${Math.round((completedSteps.length / Math.max(1, lesson.steps.length)) * 100)}%` }} />
                </div>
              </div>
              <div style={{ display: "grid", gap: 4 }}>
                {lesson.steps.map((step, idx) => {
                  const isDone = completedSteps.includes(idx);
                  return (
                    <button
                      key={step.title}
                      type="button"
                      className={`list-row${idx === activeStep ? " active" : ""}`}
                      onClick={() => setActiveStep(idx)}
                    >
                      <span className={`list-row__num${isDone ? " done" : ""}`}>
                        {isDone ? <Glyph name="check" /> : idx + 1}
                      </span>
                      <span className="list-row__grow">{step.title}</span>
                    </button>
                  );
                })}
              </div>
            </aside>

            <section style={{ display: "grid", gap: 20 }}>
              <article className="card lesson-article" aria-labelledby="flow-diagram-head">
                <div className="academy-row" style={{ flexWrap: "wrap" }}>
                  <h2 id="flow-diagram-head">Interactive Review Sequence</h2>
                  <StatusPill tone="lavender">Diagram + Text Alternative</StatusPill>
                </div>

                <svg
                  viewBox="0 0 680 120"
                  width="100%"
                  height="120"
                  role="img"
                  aria-label="Four-step senior review flow: 1 Infer intent, 2 Trace behavior, 3 Prioritize risk, 4 Propose a test"
                  style={{ background: "var(--bw-surface-canvas)", borderRadius: 12 }}
                >
                  {lesson.steps.map((step, idx) => {
                    const x = 16 + idx * 166;
                    const isActive = idx === activeStep;
                    const isDone = completedSteps.includes(idx);
                    return (
                      <g key={step.title}>
                        {idx > 0 ? (
                          <line x1={x - 18} y1="60" x2={x} y2="60" stroke="#8797b2" strokeWidth="2" />
                        ) : null}
                        <rect
                          x={x}
                          y="20"
                          width="148"
                          height="80"
                          rx="12"
                          fill={isActive ? "#152440" : isDone ? "#eff4ff" : "#FFFFFF"}
                          stroke={isActive ? "#3459d6" : isDone ? "#137960" : "#dfe5ef"}
                          strokeWidth={isActive ? "2.5" : "1.5"}
                        />
                        <text
                          x={x + 14}
                          y="45"
                          fontSize="11"
                          fontWeight="700"
                          fill={isActive ? "#adc4ff" : "#566781"}
                        >
                          STEP {idx + 1}
                        </text>
                        <text
                          x={x + 14}
                          y="68"
                          fontSize="13.5"
                          fontWeight="700"
                          fill={isActive ? "#FFFFFF" : "#152440"}
                        >
                          {step.title}
                        </text>
                        <text
                          x={x + 14}
                          y="87"
                          fontSize="11"
                          fill={isActive ? "#d8e4fb" : "#566781"}
                        >
                          {isDone ? "Checked" : "Inspect"}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }} role="tablist" aria-label="Lesson steps">
                  {lesson.steps.map((step, idx) => (
                    <button
                      key={step.title}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeStep}
                      className={`chip${idx === activeStep ? " on" : ""}`}
                      onClick={() => setActiveStep(idx)}
                    >
                      {idx + 1}. {step.title}
                    </button>
                  ))}
                </div>

                {currentStep ? (
                  <div className="card-subtle" role="tabpanel" aria-label={currentStep.title}>
                    <div className="academy-row" style={{ flexWrap: "wrap", marginBottom: 10 }}>
                      <h3 style={{ margin: 0 }}>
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
                    <p style={{ marginTop: 0, marginBottom: 12 }}>{currentStep.explanation}</p>
                    <div className="tip-box">
                      <span className="small muted" style={{ display: "block", marginBottom: 4 }}>
                        Diagram Text Alternative
                      </span>
                      <code className="mono small">{currentStep.diagramText}</code>
                    </div>
                  </div>
                ) : null}
              </article>

              <article className="card" aria-labelledby="example-comment-head">
                <h2 id="example-comment-head" style={{ marginBottom: 10 }}>
                  Model Review Comment
                </h2>
                <blockquote
                  className="tip-box"
                  style={{
                    margin: "0 0 12px",
                    borderLeft: "4px solid var(--bw-electric)",
                  }}
                >
                  {lesson.exampleComment}
                </blockquote>
                <p className="small muted" style={{ margin: 0 }}>
                  <strong>Self-reflection prompt:</strong> {lesson.reflection}
                </p>
              </article>

              <article className="card" aria-labelledby="prereq-head">
                <h2 id="prereq-head" style={{ marginBottom: 12 }}>
                  Prerequisites &amp; Objectives
                </h2>
                <div className="grid-2">
                  <div>
                    <h3 className="small muted" style={{ textTransform: "uppercase", marginBottom: 6 }}>
                      Prerequisites
                    </h3>
                    <ul style={{ marginTop: 0, paddingLeft: 18 }}>
                      {lesson.prerequisites.map((p) => (
                        <li key={p} className="small">
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="small muted" style={{ textTransform: "uppercase", marginBottom: 6 }}>
                      Learning Objectives
                    </h3>
                    <ul style={{ marginTop: 0, paddingLeft: 18 }}>
                      {lesson.objectives.map((o) => (
                        <li key={o} className="small">
                          {o}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
                  <Link href="/app/exercises" className="btn-primary">
                    <span>Practice Daily Diff Exercises</span>
                    <Glyph name="right" />
                  </Link>
                  <Link href="/app" className="btn-secondary">
                    Back to Home
                  </Link>
                </div>
              </article>
            </section>
          </div>
        )}
      </main>
    </>
  );
}
