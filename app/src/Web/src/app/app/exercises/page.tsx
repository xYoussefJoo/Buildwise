"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { Glyph } from "@/components/BrandMark";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api, ApiError } from "@/lib/api";
import type { DraftSummaryDto, ExerciseSummaryDto, Level, Track } from "@/lib/types";

type PracticeTab = "Challenges" | "Skill check" | "Projects & exams";

export default function ExercisesPage() {
  const router = useRouter();
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();
  const [tab, setTab] = useState<PracticeTab>("Challenges");
  const [trackFilter, setTrackFilter] = useState<"all" | Track>("all");
  const [levelFilter, setLevelFilter] = useState<"all" | Level>("all");
  const [items, setItems] = useState<ExerciseSummaryDto[]>([]);
  const [drafts, setDrafts] = useState<DraftSummaryDto[]>([]);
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
      const [res, draftPage] = await Promise.all([
        api.exercises({
          type: "dailyDiff",
          track: trackFilter === "all" ? undefined : trackFilter,
          level: levelFilter === "all" ? undefined : levelFilter,
        }),
        api.listDrafts().catch(() => ({ items: [] as DraftSummaryDto[], nextCursor: null, hasMore: false })),
      ]);
      setItems(res.items);
      setDrafts(draftPage.items);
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
      const existingDraft = drafts.find(
        (d) => d.contentStableId === stableId && d.contentVersion === version,
      );
      if (existingDraft) {
        router.push(`/app/reviews/${existingDraft.id}`);
        return;
      }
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
            <h1>Practice</h1>
            <p className="muted">Work through a realistic change at your own pace.</p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            disabled={startingId !== null}
            onClick={() => void startAttempt("sample", 1)}
          >
            {startingId === "sample" ? "Starting sample…" : "Quick Start: sample v1"}
          </button>
        </div>

        <div className="course-toolbar" role="tablist" aria-label="Practice sections">
          {(["Challenges", "Skill check", "Projects & exams"] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              className={`chip${tab === t ? " on" : ""}`}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === "Skill check" ? (
          <section className="card" style={{ padding: 8 }}>
            <Link href="/placement" className="list-row">
              <span className="list-row__num">
                <Glyph name="goal" />
              </span>
              <span className="list-row__grow">
                Optional skill check
                <small>Unseen A/B placement assessment · separate from course completion</small>
              </span>
              <Glyph name="next" />
            </Link>
          </section>
        ) : tab === "Projects & exams" ? (
          <section className="empty-box" role="status">
            <h2 style={{ marginBottom: 8 }}>Projects and exams are not available yet</h2>
            <p style={{ margin: "0 auto 16px", maxWidth: "56ch" }}>
              Standalone system-design projects and graded course exams do not have active server endpoints in this local
              release. Use Challenges for Daily Diff code reviews or open the optional skill check.
            </p>
            <button type="button" className="btn-primary" onClick={() => setTab("Challenges")}>
              Return to Challenges
            </button>
          </section>
        ) : (
          <>
            {drafts.length > 0 ? (
              <section className="card" style={{ marginBottom: 20, padding: 8 }} aria-label="Saved drafts">
                <div style={{ padding: "10px 14px 4px" }}>
                  <span className="eyebrow" style={{ marginBottom: 2 }}>
                    Resume saved drafts
                  </span>
                </div>
                {drafts.slice(0, 5).map((draft) => (
                  <Link key={draft.id} href={`/app/reviews/${encodeURIComponent(draft.id)}`} className="list-row">
                    <span className="list-row__num">
                      <Glyph name="Practice" />
                    </span>
                    <span className="list-row__grow">
                      {draft.contentStableId} (v{draft.contentVersion})
                      <small>Started {new Date(draft.startedAt).toLocaleString()} · saved draft</small>
                    </span>
                    <Glyph name="next" />
                  </Link>
                ))}
              </section>
            ) : null}

            <section className="card" style={{ marginBottom: 20 }} aria-label="Exercise filters">
              <div className="grid-3" style={{ alignItems: "end" }}>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor="ex-track">Language track</label>
                  <select
                    id="ex-track"
                    value={trackFilter}
                    onChange={(e) => setTrackFilter(e.target.value as "all" | Track)}
                  >
                    <option value="all">All tracks (TypeScript + C#)</option>
                    <option value="ts">TypeScript (ts)</option>
                    <option value="dotnet">C# (.NET)</option>
                  </select>
                </div>
                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor="ex-level">Experience level</label>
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
                  <Link
                    href="/app/modules/how-senior-engineers-review-code"
                    className="btn-secondary"
                    style={{ width: "100%" }}
                  >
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
                {items.map((ex) => {
                  const hasDraft = drafts.some(
                    (d) => d.contentStableId === ex.stableId && d.contentVersion === ex.version,
                  );
                  return (
                    <article key={`${ex.stableId}-${ex.version}`} className="card" style={{ display: "grid", gap: 12 }}>
                      <div className="academy-row" style={{ flexWrap: "wrap" }}>
                        <span className="mono small muted" style={{ fontWeight: 700 }}>
                          {ex.stableId} · v{ex.version}
                        </span>
                        <div style={{ display: "flex", gap: 6 }}>
                          <StatusPill tone="lavender" mono>
                            {ex.track}/{ex.level}
                          </StatusPill>
                          <StatusPill tone="ok">{ex.status}</StatusPill>
                        </div>
                      </div>
                      <div>
                        <h2 style={{ marginBottom: 6 }}>{ex.title}</h2>
                        <p className="small muted" style={{ margin: 0 }}>
                          {Array.isArray(ex.estimatedMinutes)
                            ? ex.estimatedMinutes.join("–")
                            : ex.estimatedMinutes}{" "}
                          min · Module{" "}
                          <Link href={`/app/modules/${encodeURIComponent(ex.moduleSlug)}`}>{ex.moduleSlug}</Link>
                        </p>
                      </div>
                      <div>
                        <button
                          type="button"
                          className="btn-primary"
                          disabled={startingId !== null}
                          onClick={() => void startAttempt(ex.stableId, ex.version)}
                        >
                          <span>
                            {startingId === ex.stableId
                              ? "Opening review…"
                              : hasDraft
                                ? "Resume draft"
                                : "Start Daily Diff Review"}
                          </span>
                          <Glyph name="right" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}
          </>
        )}
      </main>
    </>
  );
}
