"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api, ApiError } from "@/lib/api";
import type { ExerciseSummaryDto, Level, Track } from "@/lib/types";

export default function ExercisesPage() {
  const router = useRouter();
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();
  const [trackFilter, setTrackFilter] = useState<"all" | Track>("all");
  const [levelFilter, setLevelFilter] = useState<"all" | Level>("all");
  const [items, setItems] = useState<ExerciseSummaryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    if (profile.track === "ts" || profile.track === "dotnet") setTrackFilter(profile.track);
    if (profile.level === "junior" || profile.level === "mid") setLevelFilter(profile.level);
  }, [profile]);

  const loadExercises = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.exercises({
        type: "dailyDiff",
        track: trackFilter === "all" ? undefined : trackFilter,
        level: levelFilter === "all" ? undefined : levelFilter,
      });
      setItems(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load exercises.");
    } finally {
      setLoading(false);
    }
  }, [trackFilter, levelFilter]);

  useEffect(() => {
    if (profile) {
      void loadExercises();
    }
  }, [profile, loadExercises]);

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

  async function startAttempt(stableId: string, version: number) {
    setStartingId(stableId);
    setError(null);
    try {
      const attempt = await api.createAttempt(stableId, version, "dailyDiff");
      router.push(`/app/reviews/${attempt.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Could not create exercise attempt.");
      setStartingId(null);
    }
  }

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container">
        <div className="page-header">
          <div>
            <h1>Daily Diff Exercise Library</h1>
            <p className="muted" style={{ margin: "6px 0 0" }}>
              Cleared synthetic exercises from <code className="mono">GET /api/v1/exercises</code>. Starting creates a
              version-pinned attempt.
            </p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            disabled={startingId !== null}
            onClick={() => void startAttempt("sample", 1)}
          >
            {startingId === "sample" ? "Starting sample..." : "Quick Start: sample v1"}
          </button>
        </div>

        <section className="card" style={{ marginBottom: 18 }} aria-label="Exercise filters">
          <div className="grid-3" style={{ alignItems: "end" }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="ex-track">Track</label>
              <select
                id="ex-track"
                value={trackFilter}
                onChange={(e) => setTrackFilter(e.target.value as "all" | Track)}
              >
                <option value="all">All tracks (ts + dotnet)</option>
                <option value="ts">TypeScript (ts)</option>
                <option value="dotnet">.NET (dotnet)</option>
              </select>
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="ex-level">Level</label>
              <select
                id="ex-level"
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value as "all" | Level)}
              >
                <option value="all">All levels</option>
                <option value="junior">Junior</option>
                <option value="mid">Mid</option>
              </select>
            </div>
            <div>
              <Link href="/app/modules/how-senior-engineers-review-code" className="btn-secondary" style={{ width: "100%" }}>
                Review Visual Lesson First
              </Link>
            </div>
          </div>
        </section>

        {error ? <Banner tone="danger">{error}</Banner> : null}

        {loading ? (
          <div className="card">
            <div className="skel" style={{ width: "60%" }} />
            <div className="skel" style={{ width: "85%" }} />
          </div>
        ) : items.length === 0 ? (
          <div className="empty-box">No exercises matched the selected track and level filters.</div>
        ) : (
          <section className="grid-2" aria-label="Available exercises">
            {items.map((ex) => (
              <article key={`${ex.stableId}-${ex.version}`} className="card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 8,
                  }}
                >
                  <span className="mono small" style={{ fontWeight: 700, color: "var(--bw-ink-600)" }}>
                    {ex.stableId} · v{ex.version}
                  </span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <StatusPill tone="lavender" mono>
                      {ex.track}/{ex.level}
                    </StatusPill>
                    <StatusPill tone="ok">{ex.status}</StatusPill>
                  </div>
                </div>
                <h2 style={{ marginBottom: 6 }}>{ex.title}</h2>
                <p className="small muted" style={{ marginTop: 0, marginBottom: 14 }}>
                  Type: <code className="mono">{ex.type}</code> · Estimated{" "}
                  <span className="mono">{ex.estimatedMinutes.join("–")}</span> min · Module{" "}
                  <Link href={`/app/modules/${ex.moduleSlug}`} style={{ color: "var(--bw-ink-950)" }}>
                    {ex.moduleSlug}
                  </Link>
                </p>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={startingId !== null}
                  onClick={() => void startAttempt(ex.stableId, ex.version)}
                >
                  {startingId === ex.stableId ? "Starting review..." : "Start Daily Diff Review"}
                </button>
              </article>
            ))}
          </section>
        )}
      </main>
    </>
  );
}
