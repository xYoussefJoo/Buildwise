"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import React, { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { Glyph } from "@/components/BrandMark";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api, ApiError } from "@/lib/api";
import type { AttemptDto, MistakeCategory, ReflectionReceiptDto, ResultDto } from "@/lib/types";

const MISTAKE_CATEGORIES: MistakeCategory[] = [
  "security",
  "data",
  "design",
  "testing",
  "debugging",
  "performance",
  "tooling",
  "communication",
];

export default function AttemptResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const router = useRouter();
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();

  const [attempt, setAttempt] = useState<AttemptDto | null>(null);
  const [result, setResult] = useState<ResultDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  const [missedCategory, setMissedCategory] = useState<MistakeCategory>("testing");
  const [reasonText, setReasonText] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [reflError, setReflError] = useState<string | null>(null);
  const [savingRefl, setSavingRefl] = useState(false);
  const [receipt, setReceipt] = useState<ReflectionReceiptDto | null>(null);

  const loadResult = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [att, res] = await Promise.all([api.getAttempt(attemptId), api.getAttemptResult(attemptId)]);
      setAttempt(att);
      setResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Result is not available yet.");
    } finally {
      setLoading(false);
    }
  }, [attemptId]);

  useEffect(() => {
    if (profile) {
      void loadResult();
    }
  }, [profile, loadResult]);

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

  async function handleRetry() {
    if (!attempt || retrying) return;
    setRetrying(true);
    try {
      const nextAttempt = await api.createAttempt(
        attempt.contentStableId,
        attempt.contentVersion,
        attempt.kind || "dailyDiff",
      );
      router.push(`/app/reviews/${encodeURIComponent(nextAttempt.id)}`);
    } catch {
      router.push("/app/exercises");
    } finally {
      setRetrying(false);
    }
  }

  async function handleSaveReflection(e: React.FormEvent) {
    e.preventDefault();
    setReflError(null);
    const cleanReason = reasonText.trim();
    const cleanNext = nextAction.trim();
    if (!cleanReason || !cleanNext) {
      setReflError("Explain what caused the miss and your concrete next engineering action.");
      return;
    }

    setSavingRefl(true);
    try {
      const saved = await api.saveReflection({
        attemptId,
        missedCategory,
        why: cleanReason,
        nextAction: cleanNext,
      });
      setReceipt(saved);
    } catch (err) {
      setReflError(err instanceof ApiError ? err.detail : "Could not save reflection.");
    } finally {
      setSavingRefl(false);
    }
  }

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container">
        <div style={{ marginBottom: 16 }}>
          <Link href="/app/exercises" className="text-link">
            <Glyph name="back" />
            <span>Practice</span>
          </Link>
        </div>

        <div className="page-header">
          <div>
            <h1>Review feedback</h1>
            <p className="muted">
              {attempt ? `Review ${attempt.attemptOrdinal}` : "Your review"} ·{" "}
              {result?.humanReviewPending ? "Explanation awaiting review" : "Review complete"}
            </p>
          </div>
          {result ? (
            <StatusPill tone={result.humanReviewPending ? "lavender" : "ok"} mono>
              {result.status}
            </StatusPill>
          ) : null}
        </div>

        {error ? (
          <Banner
            tone="warn"
            title="Result unavailable"
            action={
              <Link href={`/app/reviews/${attemptId}`} className="btn-secondary">
                Back to Workspace
              </Link>
            }
          >
            {error}
          </Banner>
        ) : null}

        {loading || !result ? (
          <div className="card">
            <div className="skel" style={{ width: "55%" }} />
            <div className="skel" style={{ width: "85%" }} />
          </div>
        ) : (
          <>
            <section className="grid-4" style={{ marginBottom: 22 }} aria-label="Deterministic result metrics">
              <div className="stat-box">
                <div className="stat-k">Caught</div>
                <div className="stat-v" style={{ color: "var(--bw-electric-text)" }}>
                  {result.caught}
                </div>
                <div className="small muted">Matched deterministically</div>
              </div>
              <div className="stat-box">
                <div className="stat-k">Missed</div>
                <div className="stat-v">{result.missed}</div>
                <div className="small muted">Unmatched defects</div>
              </div>
              <div className="stat-box">
                <div className="stat-k">False alarms</div>
                <div className="stat-v">{result.falseAlarms}</div>
                <div className="small muted">Distractor / off-target</div>
              </div>
              <div className="stat-box">
                <div className="stat-k">Human review</div>
                <div className="stat-v" style={{ fontSize: 22 }}>
                  {result.humanReviewPending ? "Pending" : "Scored"}
                </div>
                <div className="small muted">
                  {result.explanationScores && result.explanationScores.length > 0
                    ? `Explanation: ${result.explanationScores.join(", ")} / 2`
                    : result.qualitativeScores && result.qualitativeScores.length > 0
                      ? `Score: ${result.qualitativeScores.join(", ")} / 2`
                      : "Awaiting human reviewer"}
                </div>
              </div>
            </section>

            <div className="grid-dash" style={{ alignItems: "start" }}>
              <section style={{ display: "grid", gap: 20 }}>
                <Banner tone="lavender" title="How feedback works">
                  Your findings are checked automatically against known issues. Unlisted observations stay separate
                  from false alarms. A reviewer assesses your explanation separately.
                </Banner>

                {result.feedback ? (
                  <article className="card">
                    <h2 style={{ marginBottom: 8 }}>Reviewer feedback</h2>
                    <p style={{ margin: 0 }}>{result.feedback}</p>
                  </article>
                ) : null}

                {attempt ? (
                  <article className="card" aria-labelledby="submitted-findings-head">
                    <div className="academy-row" style={{ marginBottom: 14, flexWrap: "wrap" }}>
                      <h2 id="submitted-findings-head">
                        Your findings ({attempt.findings.length})
                      </h2>
                      <button
                        type="button"
                        className="btn-secondary"
                        disabled={retrying}
                        onClick={() => void handleRetry()}
                      >
                        {retrying ? "Starting retry…" : "Try again"}
                      </button>
                    </div>
                    {attempt.findings.length === 0 ? (
                      <p className="muted small" style={{ margin: 0 }}>
                        No findings were included in this submission.
                      </p>
                    ) : (
                      <div style={{ display: "grid", gap: 10 }}>
                        {attempt.findings.map((f) => (
                          <div key={f.findingId} className="tip-box">
                            <div className="mono small" style={{ fontWeight: 700, marginBottom: 4 }}>
                              {f.file} L{f.fromLine}
                              {f.toLine !== f.fromLine ? `–${f.toLine}` : ""} · {f.category}
                            </div>
                            <p className="small" style={{ margin: 0, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                              {f.explanation}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                ) : null}
              </section>

              <aside className="card" aria-labelledby="reflect-head">
                <h2 id="reflect-head" style={{ marginBottom: 6 }}>
                  What will you check next time?
                </h2>
                <p className="muted small" style={{ marginTop: 0, marginBottom: 14 }}>
                  Record what slipped past your review and one habit to apply on the next diff.
                </p>

                {receipt ? (
                  <Banner tone="ok" title="Reflection saved">
                    Recorded at <span className="mono">{new Date(receipt.savedAt).toLocaleString()}</span>. View it on
                    your <Link href="/app/mistakes">Mistake map</Link>.
                  </Banner>
                ) : null}

                <form onSubmit={handleSaveReflection} noValidate>
                  <div className="field">
                    <label htmlFor="ref-cat">Missed category</label>
                    <select
                      id="ref-cat"
                      value={missedCategory}
                      onChange={(e) => setMissedCategory(e.target.value as MistakeCategory)}
                    >
                      {MISTAKE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="ref-why">
                      Why it was missed <span aria-hidden="true">*</span>
                    </label>
                    <textarea
                      id="ref-why"
                      maxLength={4000}
                      placeholder="I assumed the condition was exclusive and missed the boundary."
                      value={reasonText}
                      onChange={(e) => setReasonText(e.target.value)}
                      aria-invalid={!!reflError}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="ref-next">
                      Next action <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="ref-next"
                      type="text"
                      maxLength={1000}
                      placeholder="Always test below, at, and above each threshold."
                      value={nextAction}
                      onChange={(e) => setNextAction(e.target.value)}
                      aria-invalid={!!reflError}
                      aria-describedby={reflError ? "ref-err" : undefined}
                    />
                    {reflError ? (
                      <p id="ref-err" className="field-error" role="alert">
                        {reflError}
                      </p>
                    ) : null}
                  </div>

                  <div style={{ display: "grid", gap: 10 }}>
                    <button type="submit" className="btn-primary" disabled={savingRefl}>
                      {savingRefl ? "Saving reflection…" : "Save Reflection"}
                    </button>
                    <Link href="/app/progress" className="btn-secondary">
                      View progress
                    </Link>
                  </div>
                </form>
              </aside>
            </div>
          </>
        )}
      </main>
    </>
  );
}
