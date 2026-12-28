"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/api";
import type { CatalogPillarDto } from "@/lib/types";

export default function PillarDetailPage() {
  const { pillarSlug } = useParams<{ pillarSlug: string }>();
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();
  const [pillar, setPillar] = useState<CatalogPillarDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setLoading(true);
    api
      .catalog()
      .then((res) => {
        const match = res.items.find((p) => p.slug === pillarSlug) ?? null;
        setPillar(match);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load pillar.");
      })
      .finally(() => setLoading(false));
  }, [profile, pillarSlug]);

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

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container">
        <div className="page-header">
          <div>
            <div className="small muted" style={{ marginBottom: 4 }}>
              <Link href="/app/roadmap" style={{ color: "var(--bw-ink-700)" }}>
                Roadmap
              </Link>{" "}
              / <span className="mono">{pillarSlug}</span>
            </div>
            <h1>{pillar ? pillar.title : "Pillar Module Library"}</h1>
          </div>
          <Link href="/app/roadmap" className="btn-secondary">
            All Pillars
          </Link>
        </div>

        {error ? <Banner tone="danger">{error}</Banner> : null}

        {loading ? (
          <div className="card">
            <div className="skel" style={{ width: "55%" }} />
            <div className="skel" style={{ width: "75%" }} />
          </div>
        ) : !pillar ? (
          <div className="empty-box">
            Pillar <code className="mono">{pillarSlug}</code> is not yet published in the local pilot catalog.
          </div>
        ) : (
          <div style={{ display: "grid", gap: 12 }}>
            {pillar.modules.map((mod) => (
              <article key={mod.slug} className="card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <h2 style={{ marginBottom: 4 }}>{mod.title}</h2>
                    <span className="small muted mono">
                      slug: {mod.slug} · status: {mod.status}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <StatusPill tone={mod.status === "published" ? "ok" : "neutral"}>{mod.status}</StatusPill>
                    <Link href={`/app/modules/${mod.slug}`} className="btn-primary">
                      Start Visual Lesson
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
