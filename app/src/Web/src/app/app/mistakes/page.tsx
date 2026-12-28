"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { Glyph } from "@/components/BrandMark";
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
        <div style={{ marginBottom: 16 }}>
          <Link href="/app/progress" className="text-link">
            <Glyph name="back" />
            <span>Progress</span>
          </Link>
        </div>

        <div className="page-header">
          <div>
            <h1>Mistake map</h1>
            <p className="muted">Use past reviews and reflections to choose what to practise.</p>
          </div>
          <StatusPill tone="lavender">8 Categories · n = {mistakes.length}</StatusPill>
        </div>

        {error ? <Banner tone="danger">{error}</Banner> : null}

        {loading ? (
          <div className="card">
            <div className="skel" style={{ width: "55%" }} />
            <div className="skel" style={{ width: "85%" }} />
          </div>
        ) : (
          <>
            <section className="grid-4" style={{ marginBottom: 22 }} aria-label="Category breakdown">
              {EIGHT_CATEGORIES.map((cat) => {
                const count = countsByCategory.get(cat) ?? 0;
                const pct = mistakes.length === 0 ? 0 : Math.round((count / denominator) * 100);
                return (
                  <article key={cat} className="stat-box">
                    <div className="academy-row" style={{ marginBottom: 8 }}>
                      <strong className="mono">{cat}</strong>
                      <StatusPill tone={count > 1 ? "warn" : count === 1 ? "lavender" : "ok"}>{count}</StatusPill>
                    </div>
                    <div className="academy-meter" aria-hidden="true">
                      <span
                        style={{
                          width: `${pct}%`,
                          background: count > 1 ? "var(--bw-warn-text)" : "var(--bw-electric)",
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
              <div className="academy-row" style={{ flexWrap: "wrap", marginBottom: 14 }}>
                <h2 id="reflections-history-head">Saved Reflections &amp; Next Actions</h2>
                <Link href="/app/exercises" className="btn-primary">
                  <span>Practise a code review</span>
                  <Glyph name="right" />
                </Link>
              </div>

              {mistakes.length === 0 ? (
                <div className="empty-box">
                  Submit a review and log a reflection to see patterns here
                  {progress && progress.attempts.length > 0 ? (
                    <>
                      {" "}
                      — or{" "}
                      <Link
                        href={`/app/attempts/${progress.attempts[0].attemptId}/result`}
                        style={{ fontWeight: 700 }}
                      >
                        open your latest review feedback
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
                    <article key={`${m.attemptId}-${m.savedAt}-${idx}`} className="tip-box">
                      <div className="academy-row" style={{ flexWrap: "wrap", marginBottom: 6 }}>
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
                      <p className="small" style={{ margin: 0, overflowWrap: "anywhere" }}>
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
