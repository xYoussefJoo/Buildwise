"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/api";
import type { CatalogPillarDto } from "@/lib/types";

const PLANNED_PILLARS: Array<{ id: string; slug: string; title: string; summary: string }> = [
  {
    id: "DE",
    slug: "data-engineering",
    title: "Data Engineering & Transactions",
    summary: "Atomic mutations, pagination key stability, and idempotency keys.",
  },
  {
    id: "TD",
    slug: "technology-decisions",
    title: "Technology Decisions",
    summary: "Storage and queue trade-offs under consistency requirements.",
  },
  {
    id: "SD",
    slug: "system-design",
    title: "System Design",
    summary: "Fault isolation, timeouts, and backpressure boundaries.",
  },
  {
    id: "TR",
    slug: "testing-reliability",
    title: "Testing & Reliability",
    summary: "Boundary regression suites and contract invariants.",
  },
  {
    id: "AE",
    slug: "agentic-engineering",
    title: "Agentic Engineering",
    summary: "Auditing AI-authored patches for subtle semantic regressions.",
  },
  {
    id: "EP",
    slug: "engineering-process",
    title: "Engineering Process",
    summary: "High-signal blocking feedback and review clarity.",
  },
];

export default function RoadmapPage() {
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();
  const [catalog, setCatalog] = useState<CatalogPillarDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setLoading(true);
    api
      .catalog()
      .then((res) => {
        setCatalog(res.items);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load catalog.");
      })
      .finally(() => setLoading(false));
  }, [profile]);

  if (meLoading) {
    return (
      <>
        <AppShell mode="member" />
        <main id="main-content" className="container">
          <div className="card">
            <div className="skel" style={{ width: "40%" }} />
          </div>
        </main>
      </>
    );
  }

  if (meError || !profile) {
    return <AuthRequiredState error={meError} onRetry={reloadMe} />;
  }

  const catalogIds = new Set(catalog.map((c) => c.id));
  const planned = PLANNED_PILLARS.filter((p) => !catalogIds.has(p.id));

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container">
        <div className="page-header">
          <div>
            <h1>Seven-Pillar Learning Roadmap</h1>
            <p className="muted" style={{ margin: "6px 0 0" }}>
              Live catalog from <code className="mono">GET /api/v1/catalog</code> alongside planned pilot pillars.
            </p>
          </div>
          <Link href="/app/exercises" className="btn-primary">
            Go to Exercise Library
          </Link>
        </div>

        {error ? <Banner tone="danger">{error}</Banner> : null}

        {loading ? (
          <div className="card">
            <div className="skel" style={{ width: "50%" }} />
            <div className="skel" style={{ width: "80%" }} />
          </div>
        ) : (
          <div style={{ display: "grid", gap: 16 }}>
            {catalog.map((pillar) => (
              <section key={pillar.id} className="card" aria-labelledby={`pillar-${pillar.id}`}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                    marginBottom: 10,
                  }}
                >
                  <div>
                    <span className="mono small muted" style={{ fontWeight: 700 }}>
                      PILLAR {pillar.id}
                    </span>
                    <h2 id={`pillar-${pillar.id}`} style={{ marginTop: 2 }}>
                      {pillar.title}
                    </h2>
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {pillar.topics.map((t) => (
                      <StatusPill key={t} tone="lavender">
                        {t}
                      </StatusPill>
                    ))}
                    <StatusPill tone="ok">Published</StatusPill>
                  </div>
                </div>

                <div style={{ display: "grid", gap: 10 }}>
                  {pillar.modules.map((mod) => (
                    <div
                      key={mod.slug}
                      className="card-subtle"
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 12,
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <strong style={{ display: "block" }}>{mod.title}</strong>
                        <span className="small muted mono">
                          {mod.slug} · {mod.status}
                          {mod.synthetic ? " · synthetic" : ""}
                        </span>
                      </div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <Link href={`/app/roadmap/${pillar.slug}`} className="btn-secondary">
                          Pillar Modules
                        </Link>
                        <Link href={`/app/modules/${mod.slug}`} className="btn-primary">
                          Open Visual Lesson
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}

            <section aria-label="Planned pillars">
              <h2 style={{ marginBottom: 12 }}>Planned Pillars (Unavailable in Local Pilot)</h2>
              <div className="grid-3">
                {planned.map((p) => (
                  <article key={p.id} className="card" style={{ opacity: 0.85 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 8,
                      }}
                    >
                      <span className="mono small muted" style={{ fontWeight: 700 }}>
                        {p.id}
                      </span>
                      <StatusPill tone="neutral">Planned</StatusPill>
                    </div>
                    <h3 style={{ marginBottom: 6 }}>{p.title}</h3>
                    <p className="small muted" style={{ margin: 0 }}>
                      {p.summary}
                    </p>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  );
}
