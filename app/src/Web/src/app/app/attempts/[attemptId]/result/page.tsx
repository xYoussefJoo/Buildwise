"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import React, { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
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
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();

  const [attempt, setAttempt] = useState<AttemptDto | null>(null);
  const [result, setResult] = useState<ResultDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        <div className="page-header">
          <div>
            <h1>Attempt Result &amp; Reflection</h1>
            <p className="muted small mono" style={{ margin: "6px 0 0" }}>
              {attempt ? `${attempt.contentStableId} v${attempt.contentVersion} · attempt #${attempt.attemptOrdinal}` : attemptId}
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
            <section className="grid-4" style={{ marginBottom: 18 }} aria-label="Deterministic result metrics">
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
                <div className="stat-k">False Alarms</div>
                <div className="stat-v">{result.falseAlarms}</div>
                <div className="small muted">Distractor / off-target</div>
              </div>
              <div className="stat-box">
                <div className="stat-k">Human Review</div>
                <div className="stat-v" style={{ fontSize: 18 }}>
                  {result.humanReviewPending ? "Pending" : "Scored"}
                </div>
                <div className="small muted">
                  {result.explanationScores && result.explanationScores.length > 0
                    ? `Explanation: ${result.explanationScores.join(", ")} / 2`
                    : result.qualitativeScores && result.qualitativeScores.length > 0
                      ? `Score: ${result.qualitativeScores.join(", ")} / 2`
                      : "Qualitative scores: null"}
                </div>
              </div>
            </section>

            <div className="grid-dash" style={{ alignItems: "start" }}>
              <section style={{ display: "grid", gap: 16 }}>
                <Banner tone="lavender" title="AI explanation scoring disabled">
                  Deterministic catch/miss matching runs without AI. Qualitative scores remain{" "}
                  <code className="mono">null</code> until finalized by a human reviewer (0–2 rubric for Daily Diff).
                  Private answer keys are never returned to learner DTOs.
                </Banner>

                {result.feedback ? (
                  <article className="card">
                    <h2 style={{ marginBottom: 8 }}>Reviewer Feedback</h2>
                    <p style={{ margin: 0 }}>{result.feedback}</p>
                  </article>
                ) : null}

                {attempt ? (
                  <article className="card" aria-labelledby="submitted-findings-head">
                    <h2 id="submitted-findings-head" style={{ marginBottom: 10 }}>
                      Your Submitted Findings ({attempt.findings.length})
                    </h2>
                    {attempt.findings.length === 0 ? (
                      <p className="muted small" style={{ margin: 0 }}>
                        No findings were included in this submission.
                      </p>
                    ) : (
                      <div style={{ display: "grid", gap: 8 }}>
                        {attempt.findings.map((f) => (
                          <div key={f.findingId} className="card-subtle">
                            <div className="mono small" style={{ fontWeight: 700, marginBottom: 4 }}>
                              {f.file} L{f.fromLine}
                              {f.toLine !== f.fromLine ? `–${f.toLine}` : ""} · {f.category}
                            </div>
                            <p className="small" style={{ margin: 0, whiteSpace: "pre-wrap" }}>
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
                  Log Post-Feedback Reflection
                </h2>
                <p className="muted small" style={{ marginTop: 0, marginBottom: 14 }}>
                  Record what slipped past your review and one habit to apply on the next diff.
                </p>

                {receipt ? (
                  <Banner tone="ok" title="Reflection saved">
                    Recorded at <span className="mono">{new Date(receipt.savedAt).toLocaleString()}</span>. View it on
                    your <Link href="/app/mistakes">Mistake Map</Link>.
                  </Banner>
                ) : null}

                <form onSubmit={handleSaveReflection} noValidate>
                  <div className="field">
                    <label htmlFor="ref-cat">Missed Category</label>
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
                      placeholder="Assumed orderBy price was deterministic without checking tie-breaking..."
                      value={reasonText}
                      onChange={(e) => setReasonText(e.target.value)}
                      aria-invalid={!!reflError}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="ref-next">
                      Next Action <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="ref-next"
                      type="text"
                      maxLength={1000}
                      placeholder="Always check OFFSET/LIMIT queries for deterministic secondary sort keys."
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

                  <div style={{ display: "grid", gap: 8 }}>
                    <button type="submit" className="btn-primary" disabled={savingRefl}>
                      {savingRefl ? "Saving reflection..." : "Save Reflection"}
                    </button>
                    <Link href="/app/progress" className="btn-secondary">
                      View Progress &amp; Trends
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
