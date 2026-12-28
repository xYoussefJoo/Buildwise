"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { Glyph } from "@/components/BrandMark";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import {
  courseTitle,
  loadPublishedCourses,
  validCompletedCount,
  type Course,
} from "@/components/AcademyCourses";
import { api } from "@/lib/api";
import type { ProgressDto } from "@/lib/types";

export default function ProgressPage() {
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();
  const [progress, setProgress] = useState<ProgressDto | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setLoading(true);
    Promise.all([
      api.progress(),
      loadPublishedCourses().catch(() => [] as Course[]),
    ])
      .then(([res, loadedCourses]) => {
        setProgress(res);
        setCourses(loadedCourses);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load progress.");
      })
      .finally(() => setLoading(false));
  }, [profile]);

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

  const firstAttempts = progress?.attempts.filter((a) => a.attemptOrdinal === 1) ?? [];
  const catchPercent =
    progress?.catchRate === null || progress?.catchRate === undefined
      ? "—"
      : `${Math.round(progress.catchRate * 100)}%`;

  const startedCourses = courses.filter((c) => validCompletedCount(c.detail, c.progress) > 0);

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container">
        <div className="page-header">
          <div>
            <h1>Your progress</h1>
            <p className="muted">
              Deterministic catch rates and placement design scores are tracked on separate scales.
            </p>
          </div>
          <StatusPill tone="lavender">Retries excluded from ordinal-1 aggregates</StatusPill>
        </div>

        {error ? <Banner tone="danger">{error}</Banner> : null}

        {loading || !progress ? (
          <div className="card">
            <div className="skel" style={{ width: "55%" }} />
            <div className="skel" style={{ width: "85%" }} />
          </div>
        ) : (
          <>
            <section className="grid-4" style={{ marginBottom: 22 }}>
              <div className="stat-box">
                <div className="stat-k">First-Attempt Catch Rate</div>
                <div className="stat-v">{catchPercent}</div>
                <div className="small muted">
                  {progress.caught} / {progress.total} expected bugs
                </div>
              </div>
              <div className="stat-box">
                <div className="stat-k">Sample Size</div>
                <div className="stat-v">{progress.sampleSize}</div>
                <div className="small muted">Submitted ordinal-1 reviews</div>
              </div>
              <div className="stat-box">
                <div className="stat-k">Reflections Logged</div>
                <div className="stat-v">{progress.reflectionCount}</div>
                <div className="small muted">Linked in Mistake map</div>
              </div>
              <div className="stat-box">
                <div className="stat-k">Next Recommended</div>
                <div className="stat-v" style={{ fontSize: 18 }}>
                  {progress.nextAction}
                </div>
                <div className="small muted">Server-derived action</div>
              </div>
            </section>

            <section className="grid-2" style={{ marginBottom: 22, alignItems: "start" }}>
              <div className="card">
                <h2 style={{ marginBottom: 12 }}>Course progress</h2>
                {startedCourses.length === 0 ? (
                  <div>
                    <p className="muted" style={{ marginTop: 0 }}>
                      Start a course to track completed lessons here.
                    </p>
                    <Link href="/app/roadmap" className="text-link">
                      <span>Explore courses</span>
                      <Glyph name="right" />
                    </Link>
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: 18 }}>
                    {startedCourses.map((c) => {
                      const total = c.detail?.lessons?.length ?? 0;
                      const done = validCompletedCount(c.detail, c.progress);
                      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                      return (
                        <div key={`${c.module.slug}:${c.module.version ?? 1}`}>
                          <Link
                            href={`/app/modules/${encodeURIComponent(c.module.slug)}`}
                            className="text-link"
                          >
                            {courseTitle(c.module)}
                          </Link>
                          <div className="academy-meter" aria-hidden="true">
                            <span style={{ width: `${pct}%` }} />
                          </div>
                          <small className="muted">
                            {done} of {total} lessons complete
                          </small>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="card" style={{ padding: "25px 25px 10px" }}>
                <h2 style={{ marginBottom: 10 }}>Review activity</h2>
                <Link href="/app/mistakes" className="list-row">
                  <span className="list-row__num">
                    <Glyph name="goal" />
                  </span>
                  <span className="list-row__grow">
                    Mistake map
                    <small>{progress.reflectionCount} logged reflections</small>
                  </span>
                  <Glyph name="next" />
                </Link>
                {progress.attempts.length > 0 ? (
                  <Link
                    href={`/app/attempts/${encodeURIComponent(progress.attempts[0].attemptId)}/result`}
                    className="list-row"
                  >
                    <span className="list-row__num done">
                      <Glyph name="check" />
                    </span>
                    <span className="list-row__grow">
                      Latest feedback
                      <small>{progress.attempts[0].contentStableId}</small>
                    </span>
                    <Glyph name="next" />
                  </Link>
                ) : (
                  <Link href="/app/exercises" className="list-row">
                    <span className="list-row__num">
                      <Glyph name="Practice" />
                    </span>
                    <span className="list-row__grow">
                      Try your first review
                      <small>15–20 minutes</small>
                    </span>
                    <Glyph name="next" />
                  </Link>
                )}
                <Link href="/placement" className="list-row">
                  <span className="list-row__num">
                    <Glyph name="award" />
                  </span>
                  <span className="list-row__grow">
                    Optional skill check
                    <small>Unseen A/B placement · certificates are not issued in this local build</small>
                  </span>
                  <Glyph name="next" />
                </Link>
              </div>
            </section>

            <div className="grid-2" style={{ marginBottom: 22, alignItems: "start" }}>
              <section className="card" aria-labelledby="trend-head">
                <div className="academy-row" style={{ marginBottom: 12 }}>
                  <h2 id="trend-head">Catch Rate Trend (n = {firstAttempts.length})</h2>
                  <StatusPill tone="ok">Deterministic</StatusPill>
                </div>

                {firstAttempts.length === 0 ? (
                  <div className="empty-box">
                    No submitted first attempts yet. Complete a Daily Diff review to plot your baseline catch rate.
                  </div>
                ) : (
                  <svg
                    viewBox="0 0 460 150"
                    width="100%"
                    height="150"
                    role="img"
                    aria-label={`First-attempt catch rates across ${firstAttempts.length} submissions`}
                  >
                    <line x1="36" y1="20" x2="440" y2="20" stroke="var(--bw-border-subtle)" />
                    <line x1="36" y1="70" x2="440" y2="70" stroke="var(--bw-border-subtle)" />
                    <line x1="36" y1="120" x2="440" y2="120" stroke="var(--bw-border-strong)" />
                    <text x="6" y="24" fontSize="10" fill="var(--bw-ink-600)">
                      100%
                    </text>
                    <text x="12" y="74" fontSize="10" fill="var(--bw-ink-600)">
                      50%
                    </text>
                    <text x="18" y="124" fontSize="10" fill="var(--bw-ink-600)">
                      0%
                    </text>
                    {(() => {
                      const pts = firstAttempts.map((a, idx) => {
                        const x =
                          firstAttempts.length === 1
                            ? 240
                            : 52 + (idx * 370) / (firstAttempts.length - 1);
                        const ratio = a.total > 0 ? a.caught / a.total : 0;
                        const y = 120 - ratio * 100;
                        return { x, y, label: `${Math.round(ratio * 100)}%` };
                      });
                      const poly = pts.map((p) => `${p.x},${p.y}`).join(" ");
                      return (
                        <>
                          {pts.length > 1 ? (
                            <polyline fill="none" stroke="var(--bw-electric)" strokeWidth="2.5" points={poly} />
                          ) : null}
                          {pts.map((p, i) => (
                            <g key={i}>
                              <circle
                                cx={p.x}
                                cy={p.y}
                                r="5"
                                fill="var(--bw-electric-tint)"
                                stroke="var(--bw-electric)"
                                strokeWidth="2"
                              />
                              <text
                                x={p.x - 10}
                                y={Math.max(14, p.y - 10)}
                                fontSize="10.5"
                                fontWeight="700"
                                fill="var(--bw-ink-950)"
                              >
                                {p.label}
                              </text>
                            </g>
                          ))}
                        </>
                      );
                    })()}
                  </svg>
                )}
              </section>

              <section className="card" aria-labelledby="placement-prog-head">
                <div className="academy-row" style={{ marginBottom: 12 }}>
                  <h2 id="placement-prog-head">Unseen Placements</h2>
                  <Link href="/placement" className="btn-secondary">
                    Placement Brief
                  </Link>
                </div>

                {progress.placements.length === 0 ? (
                  <div className="empty-box">
                    No placement started yet. Cohort P1/P2 and DD-001 are excluded from baseline comparisons.
                  </div>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th scope="col">Stage</th>
                          <th scope="col">Track</th>
                          <th scope="col">Catch</th>
                          <th scope="col">Design (0–10)</th>
                          <th scope="col">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {progress.placements.map((p) => (
                          <tr key={p.placementId}>
                            <td>{p.stage}</td>
                            <td className="mono">{p.track}</td>
                            <td className="mono">{p.caught === null ? "—" : `${p.caught}/${p.total}`}</td>
                            <td className="mono">{p.designScore === null ? "Pending" : p.designScore}</td>
                            <td>
                              <StatusPill tone={p.status === "assigned" ? "warn" : "lavender"}>{p.status}</StatusPill>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>

            <section className="card" aria-labelledby="attempt-history-head">
              <h2 id="attempt-history-head" style={{ marginBottom: 14 }}>
                Daily Diff Attempt History ({progress.attempts.length})
              </h2>
              {progress.attempts.length === 0 ? (
                <div className="empty-box">No submitted Daily Diff attempts recorded yet.</div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">Exercise</th>
                        <th scope="col">Ordinal</th>
                        <th scope="col">Caught</th>
                        <th scope="col">False Alarms</th>
                        <th scope="col">Human Review</th>
                        <th scope="col">Explanation</th>
                        <th scope="col">Reflected</th>
                        <th scope="col">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {progress.attempts.map((a) => (
                        <tr key={a.attemptId}>
                          <td className="mono">
                            {a.contentStableId} v{a.contentVersion}
                          </td>
                          <td className="mono">
                            #{a.attemptOrdinal}{" "}
                            {a.attemptOrdinal > 1 ? <span className="pill pill-neutral">retry</span> : null}
                          </td>
                          <td className="mono">
                            {a.caught} / {a.total}
                          </td>
                          <td className="mono">{a.falseAlarms}</td>
                          <td>
                            <StatusPill tone={a.humanReviewPending ? "lavender" : "ok"}>
                              {a.humanReviewPending ? "pending" : "scored"}
                            </StatusPill>
                          </td>
                          <td className="mono">
                            {a.explanationScore !== null && a.explanationScore !== undefined
                              ? `${a.explanationScore} / 2`
                              : "—"}
                          </td>
                          <td>{a.reflected ? "Yes" : "No"}</td>
                          <td>
                            <Link href={`/app/attempts/${a.attemptId}/result`} className="btn-secondary">
                              Open
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
