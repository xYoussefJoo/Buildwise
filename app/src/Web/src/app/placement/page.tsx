"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { Glyph } from "@/components/BrandMark";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api, ApiError } from "@/lib/api";
import type { Level, ProgressDto, Track } from "@/lib/types";

export default function PlacementBriefPage() {
  const router = useRouter();
  const { profile, loading, error, reload } = useMemberProfile();
  const [progress, setProgress] = useState<ProgressDto | null>(null);
  const [track, setTrack] = useState<Track>("ts");
  const [level, setLevel] = useState<Level>("junior");
  const [confirmed, setConfirmed] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!profile) return;
    if (profile.track === "ts" || profile.track === "dotnet") setTrack(profile.track);
    if (profile.level === "junior" || profile.level === "mid") setLevel(profile.level);
    api.progress().then(setProgress).catch(() => {});
  }, [profile]);

  if (loading) {
    return (
      <>
        <AppShell mode="member" />
        <main id="main-content" className="container-narrow">
          <div className="card">
            <div className="skel" style={{ width: "45%" }} />
            <div className="skel" style={{ width: "90%" }} />
          </div>
        </main>
      </>
    );
  }

  if (error || !profile) {
    return <AuthRequiredState error={error} onRetry={reload} />;
  }

  const activePlacement = progress?.placements.find((p) => p.status === "assigned");

  async function handleStart(e: React.FormEvent) {
    e.preventDefault();
    setConfirmError(null);
    setStartError(null);
    if (!confirmed && !activePlacement) {
      setConfirmError("Confirm that you will work independently without AI tools.");
      return;
    }

    setStarting(true);
    try {
      const ws = await api.startPlacement(track, level);
      router.push(`/placement/${ws.placementId}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setStartError(err.detail);
      } else {
        setStartError(err instanceof Error ? err.message : "Could not start placement.");
      }
    } finally {
      setStarting(false);
    }
  }

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container-narrow">
        <div style={{ marginBottom: 16 }}>
          <Link href="/app/progress" className="text-link">
            <Glyph name="back" />
            <span>Progress</span>
          </Link>
        </div>

        <div className="page-header">
          <div>
            <h1>Optional skill check</h1>
            <p className="muted">
              Fresh balanced A/B placement calibrated independently from practice exercises.
            </p>
          </div>
          <StatusPill tone="lavender">Human Design Review Required</StatusPill>
        </div>

        <Banner tone="lavender" title="Separate from course completion">
          Skill checks assign an unseen A/B form for your track and enforce a provisional 28-day retest interval.
          Catch count is deterministic; qualitative design score (0–10) and Junior/Mid recommendation stay{" "}
          <code className="mono">pending_design_review</code> until reviewed by a human.
        </Banner>

        {activePlacement ? (
          <Banner
            tone="ok"
            title="Active placement assignment found"
            action={
              <Link href={`/placement/${activePlacement.placementId}`} className="btn-primary">
                Resume Placement
              </Link>
            }
          >
            Track <code className="mono">{activePlacement.track}</code> · stage{" "}
            <code className="mono">{activePlacement.stage}</code> is currently open.
          </Banner>
        ) : null}

        {startError ? (
          <Banner tone="danger" title="Cannot start placement">
            {startError}
          </Banner>
        ) : null}

        <form onSubmit={handleStart} className="card" noValidate>
          <h2 style={{ marginBottom: 12 }}>Placement configuration</h2>
          <ul className="muted" style={{ marginTop: 0, marginBottom: 18, paddingLeft: 20 }}>
            <li>Work without external AI assistants so baseline evidence remains valid.</li>
            <li>Report correctness defects with category <code className="mono">correctness</code> and 1-based lines.</li>
            <li>Provide a written concurrency / state-safety design response before submitting.</li>
          </ul>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="pl-track">Language</label>
              <select id="pl-track" value={track} onChange={(e) => setTrack(e.target.value as Track)}>
                <option value="ts">TypeScript / Node (ts)</option>
                <option value="dotnet">C# / .NET (dotnet)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="pl-level">Target level</label>
              <select id="pl-level" value={level} onChange={(e) => setLevel(e.target.value as Level)}>
                <option value="junior">Junior</option>
                <option value="mid">Mid</option>
              </select>
            </div>
          </div>

          <label
            htmlFor="pl-confirm"
            className="tip-box"
            style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 16, cursor: "pointer" }}
          >
            <input
              id="pl-confirm"
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              aria-invalid={!!confirmError}
              aria-describedby={confirmError ? "pl-confirm-err" : undefined}
              style={{ width: 20, height: 20, marginTop: 2, flexShrink: 0 }}
            />
            <span>
              <strong>Independent assessment confirmation</strong>
              <span className="small muted" style={{ display: "block" }}>
                I understand this is a fresh A/B placement and I will complete it without AI assistance.
              </span>
            </span>
          </label>
          {confirmError ? (
            <p id="pl-confirm-err" className="field-error" role="alert" style={{ marginBottom: 12 }}>
              {confirmError}
            </p>
          ) : null}

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button type="submit" className="btn-primary" disabled={starting}>
              {starting
                ? "Assigning placement…"
                : activePlacement
                  ? "Resume / Start Placement"
                  : "Start Skill Check"}
            </button>
            <Link href="/app" className="btn-secondary">
              Back to Home
            </Link>
          </div>
        </form>

        {progress && progress.placements.length > 0 ? (
          <section className="card" style={{ marginTop: 22 }} aria-labelledby="pl-hist-head">
            <h2 id="pl-hist-head" style={{ marginBottom: 14 }}>
              Your placement history
            </h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Placement</th>
                    <th scope="col">Track</th>
                    <th scope="col">Stage</th>
                    <th scope="col">Status</th>
                    <th scope="col">Caught</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {progress.placements.map((p) => (
                    <tr key={p.placementId}>
                      <td className="mono small">{p.placementId.slice(0, 8)}…</td>
                      <td className="mono">{p.track}</td>
                      <td>{p.stage}</td>
                      <td>
                        <StatusPill tone={p.status === "assigned" ? "warn" : "lavender"}>{p.status}</StatusPill>
                      </td>
                      <td className="mono">{p.caught === null ? "—" : `${p.caught} / ${p.total}`}</td>
                      <td>
                        <Link
                          href={
                            p.status === "assigned"
                              ? `/placement/${p.placementId}`
                              : `/placement/${p.placementId}/result`
                          }
                          className="btn-secondary"
                        >
                          {p.status === "assigned" ? "Resume" : "View Result"}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </main>
    </>
  );
}
