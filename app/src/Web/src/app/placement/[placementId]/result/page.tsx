"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { Glyph } from "@/components/BrandMark";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/api";
import type { PlacementResultDto } from "@/lib/types";

export default function PlacementResultPage() {
  const { placementId } = useParams<{ placementId: string }>();
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();
  const [result, setResult] = useState<PlacementResultDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setLoading(true);
    api
      .getPlacementResult(placementId)
      .then((res) => {
        setResult(res);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Could not load placement result.");
      })
      .finally(() => setLoading(false));
  }, [profile, placementId]);

  if (meLoading) {
    return (
      <>
        <AppShell mode="member" />
        <main id="main-content" className="container-narrow">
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

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container-narrow">
        <div style={{ marginBottom: 16 }}>
          <Link href="/placement" className="text-link">
            <Glyph name="back" />
            <span>Skill check</span>
          </Link>
        </div>

        <div className="page-header">
          <div>
            <h1>Placement Result</h1>
            <p className="muted small mono">placementId: {placementId}</p>
          </div>
          {result ? (
            <StatusPill tone={result.designScore === null ? "lavender" : "ok"}>{result.status}</StatusPill>
          ) : null}
        </div>

        {error ? <Banner tone="danger">{error}</Banner> : null}

        {loading || !result ? (
          <div className="card">
            <div className="skel" style={{ width: "60%" }} />
            <div className="skel" style={{ width: "80%" }} />
          </div>
        ) : (
          <>
            <Banner tone="lavender" title="Separate scales: deterministic catch vs. human design review">
              Deterministic catch count never generates an automated level recommendation without human review.
            </Banner>

            <section className="grid-3" style={{ marginBottom: 22 }}>
              <div className="stat-box">
                <div className="stat-k">Deterministic Catch</div>
                <div className="stat-v">
                  {result.caught} / {result.total}
                </div>
                <div className="small muted">Answer key remains private</div>
              </div>
              <div className="stat-box">
                <div className="stat-k">Human Design Score</div>
                <div className="stat-v" style={{ fontSize: 22 }}>
                  {result.designScore === null ? "Pending" : `${result.designScore} / 10`}
                </div>
                <div className="small muted">
                  {result.designScore === null ? "Awaiting reviewer scoring" : "Scored by reviewer"}
                </div>
              </div>
              <div className="stat-box">
                <div className="stat-k">Level Recommendation</div>
                <div className="stat-v" style={{ fontSize: 18 }}>
                  {result.recommendation ?? "pending_design_review"}
                </div>
                <div className="small muted">Mid requires catch &ge; 2/3 &amp; design &ge; 6/10</div>
              </div>
            </section>

            {result.feedback ? (
              <section className="card" style={{ marginBottom: 22 }}>
                <h2 style={{ marginBottom: 6 }}>Reviewer Feedback</h2>
                <p style={{ margin: 0 }}>{result.feedback}</p>
              </section>
            ) : null}

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link href="/app/modules/how-senior-engineers-review-code" className="btn-primary">
                <span>Open review course</span>
                <Glyph name="right" />
              </Link>
              <Link href="/app/exercises" className="btn-secondary">
                Browse practice
              </Link>
              <Link href="/app" className="btn-secondary">
                Home
              </Link>
            </div>
          </>
        )}
      </main>
    </>
  );
}
