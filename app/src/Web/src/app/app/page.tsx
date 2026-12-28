"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/api";
import type { DraftSummaryDto, ProgressDto } from "@/lib/types";

function describeNextAction(nextAction: string, progress: ProgressDto | null, drafts: DraftSummaryDto[]) {
  const openPlacement = progress?.placements.find((p) => p.status === "assigned");
  const unreflected = progress?.attempts.find((a) => !a.reflected);
  const firstDraft = drafts[0];

  switch (nextAction) {
    case "resume_placement":
      return {
        title: "Resume your unseen placement assessment",
        body: "Complete your correctness findings and concurrency design response before submitting.",
        href: openPlacement ? `/placement/${openPlacement.placementId}` : "/placement",
        cta: "Resume Placement",
      };
    case "resume_draft":
      return {
        title: "Resume your saved Daily Diff draft",
        body: "Pick up where you left off. Your findings and revision counter are persisted in SQLite.",
        href: firstDraft ? `/app/reviews/${firstDraft.id}` : "/app/exercises",
        cta: firstDraft ? `Resume ${firstDraft.contentStableId}` : "Open Exercises",
      };
    case "reflect":
      return {
        title: "Log a reflection on your submitted attempt",
        body: "Capture the missed category and next engineering habit so your Mistake Map stays current.",
        href: unreflected ? `/app/attempts/${unreflected.attemptId}/result` : "/app/mistakes",
        cta: "Review Result & Reflect",
      };
    case "start_placement":
      return {
        title: "Start your fresh A/B placement",
        body: "Establish an honest baseline before practicing cleared Daily Diff exercises.",
        href: "/placement",
        cta: "Start Placement",
      };
    case "start_lesson":
      return {
        title: "Read the visual code review lesson",
        body: "Learn the 4-step intent, trace, risk-prioritization, and regression-test method.",
        href: "/app/modules/how-senior-engineers-review-code",
        cta: "Open Visual Lesson",
      };
    default:
      return {
        title: "Start your next Daily Diff exercise",
        body: "Practice spotting blocking defects and writing reproducible regression tests.",
        href: "/app/exercises",
        cta: "Browse Exercises",
      };
  }
}

export default function DashboardPage() {
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();
  const [progress, setProgress] = useState<ProgressDto | null>(null);
  const [drafts, setDrafts] = useState<DraftSummaryDto[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [prog, draftPage] = await Promise.all([api.progress(), api.listDrafts()]);
      setProgress(prog);
      setDrafts(draftPage.items);
      setNextCursor(draftPage.nextCursor);
      setHasMore(draftPage.hasMore);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Could not load dashboard state.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (profile) {
      void loadDashboard();
    }
  }, [profile, loadDashboard]);

  async function handleLoadMoreDrafts() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await api.listDrafts(nextCursor);
      setDrafts((prev) => [...prev, ...page.items]);
      setNextCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch {
      // Discard expired process-local cursor and refresh from page 1
      await loadDashboard();
    } finally {
      setLoadingMore(false);
    }
  }

  if (meLoading) {
    return (
      <>
        <AppShell mode="member" />
        <main id="main-content" className="container">
          <div className="card">
            <div className="skel" style={{ width: "35%" }} />
            <div className="skel" style={{ width: "75%" }} />
          </div>
        </main>
      </>
    );
  }

  if (meError || !profile) {
    return <AuthRequiredState error={meError} onRetry={reloadMe} />;
  }

  const next = describeNextAction(progress?.nextAction ?? "start_lesson", progress, drafts);
  const catchPercent =
    progress?.catchRate === null || progress?.catchRate === undefined
      ? "—"
      : `${Math.round(progress.catchRate * 100)}%`;

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container">
        <div className="page-header">
          <div>
            <h1>Practice Dashboard</h1>
            <p className="muted" style={{ margin: "6px 0 0" }}>
              Active track <span className="mono">{profile.track ?? "unset"}</span> · level{" "}
              <span className="mono">{profile.level ?? "unset"}</span>
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <StatusPill tone="lavender">AI scoring: {profile.aiScoringEnabled ? "enabled" : "disabled"}</StatusPill>
            <StatusPill tone={profile.status === "active" ? "ok" : "warn"}>{profile.status}</StatusPill>
          </div>
        </div>

        {profile.status !== "active" ? (
          <Banner
            tone="warn"
            title="Finish onboarding preferences & consents"
            action={
              <Link href="/onboarding" className="btn-primary">
                Complete Onboarding
              </Link>
            }
          >
            Select your track, level, goal, and record both v1 consent choices (both can be false) to activate your
            profile.
          </Banner>
        ) : null}

        {dataError ? (
          <Banner
            tone="danger"
            title="Failed to refresh progress"
            action={
              <button type="button" className="btn-secondary" onClick={() => void loadDashboard()}>
                Retry
              </button>
            }
          >
            {dataError}
          </Banner>
        ) : null}

        <div className="grid-dash" style={{ marginBottom: 20 }}>
          <section className="card-dark" aria-labelledby="next-action-head">
            <div>
              <span className="pill pill-ok mono" style={{ marginBottom: 12 }}>
                nextAction: {progress?.nextAction ?? "loading"}
              </span>
              <h2 id="next-action-head" style={{ fontSize: "1.35rem", marginBottom: 8 }}>
                {next.title}
              </h2>
              <p style={{ color: "#D1D5DB", marginTop: 0, marginBottom: 20 }}>{next.body}</p>
            </div>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link href={next.href} className="btn-primary">
                {next.cta}
              </Link>
              <Link href="/app/roadmap" className="btn-header">
                View 7-Pillar Roadmap
              </Link>
            </div>
          </section>

          <section className="card" aria-labelledby="snapshot-head">
            <h2 id="snapshot-head" style={{ marginBottom: 12 }}>
              Evidence Snapshot (First Attempts)
            </h2>
            <div className="grid-2" style={{ gap: 10 }}>
              <div className="stat-box">
                <div className="stat-k">Catch Rate</div>
                <div className="stat-v">{loadingData ? "…" : catchPercent}</div>
                <div className="small muted">
                  {progress ? `${progress.caught} / ${progress.total} bugs` : "No submitted evidence"}
                </div>
              </div>
              <div className="stat-box">
                <div className="stat-k">Sample Size</div>
                <div className="stat-v">{loadingData ? "…" : (progress?.sampleSize ?? 0)}</div>
                <div className="small muted">Ordinal 1 only</div>
              </div>
              <div className="stat-box">
                <div className="stat-k">Reflections</div>
                <div className="stat-v">{loadingData ? "…" : (progress?.reflectionCount ?? 0)}</div>
                <div className="small muted">Logged post-submit</div>
              </div>
              <div className="stat-box">
                <div className="stat-k">Open Drafts</div>
                <div className="stat-v">{loadingData ? "…" : drafts.length}</div>
                <div className="small muted">Resumable Daily Diffs</div>
              </div>
            </div>
          </section>
        </div>

        <div className="grid-2" style={{ alignItems: "start" }}>
          <section className="card" aria-labelledby="drafts-head">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                marginBottom: 12,
              }}
            >
              <h2 id="drafts-head">Resumable Drafts</h2>
              <Link href="/app/exercises" className="btn-secondary">
                New Exercise
              </Link>
            </div>

            {loadingData ? (
              <div>
                <div className="skel" style={{ width: "80%" }} />
                <div className="skel" style={{ width: "60%" }} />
              </div>
            ) : drafts.length === 0 ? (
              <div className="empty-box">
                No unsubmitted Daily Diff drafts yet. Start an exercise from the{" "}
                <Link href="/app/exercises" style={{ fontWeight: 700, color: "var(--bw-electric-text)" }}>
                  Exercise Library
                </Link>
                .
              </div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {drafts.map((d) => (
                  <div
                    key={d.id}
                    className="card-subtle"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <div className="mono" style={{ fontWeight: 700 }}>
                        {d.contentStableId} <span className="muted">v{d.contentVersion}</span>
                      </div>
                      <div className="small muted mono">
                        {d.kind} · started {new Date(d.startedAt).toLocaleString()}
                      </div>
                    </div>
                    <Link href={`/app/reviews/${d.id}`} className="btn-primary">
                      Resume Draft
                    </Link>
                  </div>
                ))}
                {hasMore ? (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => void handleLoadMoreDrafts()}
                    disabled={loadingMore}
                  >
                    {loadingMore ? "Loading..." : "Load more drafts"}
                  </button>
                ) : null}
              </div>
            )}
          </section>

          <section className="card" aria-labelledby="recent-head">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                marginBottom: 12,
              }}
            >
              <h2 id="recent-head">Recent Submitted Reviews</h2>
              <Link href="/app/progress" className="btn-secondary">
                Full Progress
              </Link>
            </div>

            {loadingData ? (
              <div>
                <div className="skel" style={{ width: "80%" }} />
                <div className="skel" style={{ width: "60%" }} />
              </div>
            ) : !progress || progress.attempts.length === 0 ? (
              <div className="empty-box">
                No submitted Daily Diff reviews yet. Complete a review to view deterministic catch metrics.
              </div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {progress.attempts.slice(-5).reverse().map((a) => (
                  <div
                    key={a.attemptId}
                    className="card-subtle"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <div className="mono" style={{ fontWeight: 700 }}>
                        {a.contentStableId} <span className="muted">#{a.attemptOrdinal}</span>
                      </div>
                      <div className="small muted mono">
                        caught {a.caught}/{a.total} · falseAlarms {a.falseAlarms} ·{" "}
                        {a.reflected ? "reflected" : "needs reflection"}
                      </div>
                    </div>
                    <Link href={`/app/attempts/${a.attemptId}/result`} className="btn-secondary">
                      Open Result
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
