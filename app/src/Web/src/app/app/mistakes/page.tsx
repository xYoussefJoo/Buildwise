"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/api";
import type { MistakeCategory, MistakeDto, ProgressDto } from "@/lib/types";

const EIGHT_CATEGORIES: MistakeCategory[] = [
  "security",
  "data",
  "design",
  "testing",
  "debugging",
  "performance",
  "tooling",
  "communication",
];

export default function MistakesPage() {
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();
  const [mistakes, setMistakes] = useState<MistakeDto[]>([]);
  const [progress, setProgress] = useState<ProgressDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setLoading(true);
    Promise.all([api.mistakes(), api.progress()])
      .then(([m, p]) => {
        setMistakes(m.items);
        setProgress(p);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load mistake history.");
      })
      .finally(() => setLoading(false));
  }, [profile]);

  const countsByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const cat of EIGHT_CATEGORIES) map.set(cat, 0);
    for (const item of mistakes) {
      map.set(item.category, (map.get(item.category) ?? 0) + 1);
    }
    return map;
  }, [mistakes]);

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

  const denominator = Math.max(1, mistakes.length);

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container">
        <div className="page-header">
          <div>
            <h1>Eight-Category Mistake Map</h1>
            <p className="muted" style={{ margin: "6px 0 0" }}>
              Self-reported reflections from submitted reviews (<code className="mono">GET /api/v1/mistakes</code>).
            </p>
          </div>
          <StatusPill tone="lavender">Fixed 8 Categories · n = {mistakes.length}</StatusPill>
        </div>

        {error ? <Banner tone="danger">{error}</Banner> : null}

        {loading ? (
          <div className="card">
            <div className="skel" style={{ width: "55%" }} />
            <div className="skel" style={{ width: "85%" }} />
          </div>
        ) : (
          <>
            <section className="grid-4" style={{ marginBottom: 20 }} aria-label="Category breakdown">
              {EIGHT_CATEGORIES.map((cat) => {
                const count = countsByCategory.get(cat) ?? 0;
                const pct = mistakes.length === 0 ? 0 : Math.round((count / denominator) * 100);
                return (
                  <article key={cat} className="stat-box">
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 8,
                      }}
                    >
                      <strong className="mono">{cat}</strong>
                      <StatusPill tone={count > 1 ? "warn" : count === 1 ? "lavender" : "ok"}>
                        {count}
                      </StatusPill>
                    </div>
                    <div
                      style={{
                        height: 6,
                        background: "var(--bw-surface-subtle)",
                        borderRadius: 999,
                        overflow: "hidden",
                        marginBottom: 6,
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          background: count > 1 ? "var(--bw-warn-text)" : "var(--bw-lavender-text)",
                        }}
                      />
                    </div>
                    <span className="small muted mono">
                      {count} / {mistakes.length} reflections
                    </span>
                  </article>
                );
              })}
            </section>

            <section className="card" aria-labelledby="reflections-history-head">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  flexWrap: "wrap",
                  marginBottom: 14,
                }}
              >
                <h2 id="reflections-history-head">Saved Reflections &amp; Next Actions</h2>
                <Link href="/app/exercises" className="btn-primary">
                  Practice Next Exercise
                </Link>
              </div>

              {mistakes.length === 0 ? (
                <div className="empty-box">
                  No reflections recorded yet. Submit a Daily Diff review and log a reflection from its result page
                  {progress && progress.attempts.length > 0 ? (
                    <>
                      {" "}
                      — for example{" "}
                      <Link
                        href={`/app/attempts/${progress.attempts[0].attemptId}/result`}
                        style={{ fontWeight: 700 }}
                      >
                        open your latest attempt result
                      </Link>
                      .
                    </>
                  ) : (
                    "."
                  )}
                </div>
              ) : (
                <div style={{ display: "grid", gap: 10 }}>
                  {mistakes.map((m, idx) => (
                    <article key={`${m.attemptId}-${m.savedAt}-${idx}`} className="card-subtle">
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          flexWrap: "wrap",
                          marginBottom: 6,
                        }}
                      >
                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                          <StatusPill tone="lavender" mono>
                            {m.category}
                          </StatusPill>
                          <Link href={`/app/attempts/${m.attemptId}/result`} className="mono small">
                            attempt {m.attemptId.slice(0, 8)}…
                          </Link>
                        </div>
                        <span className="small muted mono">{new Date(m.savedAt).toLocaleString()}</span>
                      </div>
                      <p className="small" style={{ margin: 0 }}>
                        <strong>Next action:</strong> {m.nextAction}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
