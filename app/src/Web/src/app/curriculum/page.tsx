import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { StatusPill } from "@/components/StatusPill";

const PILLARS = [
  {
    code: "CR",
    slug: "code-review",
    title: "Code Review & Defect Catching",
    status: "active",
    summary: "Trace requirement intent, spot blocking regressions on boundaries, and write reproducible tests.",
    moduleTitle: "How Senior Engineers Review Code",
  },
  {
    code: "DE",
    slug: "data-engineering",
    title: "Data & Transaction Boundaries",
    status: "planned",
    summary: "Idempotent writes, transaction isolation, and pagination invariants under concurrent catalog updates.",
    moduleTitle: "Planned after pilot slice",
  },
  {
    code: "TD",
    slug: "technology-decisions",
    title: "Technology & Trade-off Decisions",
    status: "planned",
    summary: "Evaluate queuing, caching, and storage consistency under operational constraints.",
    moduleTitle: "Planned after pilot slice",
  },
  {
    code: "SD",
    slug: "system-design",
    title: "System Design & Failure Modes",
    status: "planned",
    summary: "Backpressure, retry storms, and graceful degradation without inventing metrics.",
    moduleTitle: "Planned after pilot slice",
  },
  {
    code: "TR",
    slug: "testing-reliability",
    title: "Testing & Reliability Verification",
    status: "planned",
    summary: "Deterministic test design, boundary assertions, and contract verification.",
    moduleTitle: "Planned after pilot slice",
  },
  {
    code: "AE",
    slug: "agentic-engineering",
    title: "Agentic Engineering Review",
    status: "planned",
    summary: "Auditing AI-generated diffs for subtle off-by-one, ordering, and authorization gaps.",
    moduleTitle: "Planned after pilot slice",
  },
  {
    code: "EP",
    slug: "engineering-process",
    title: "Engineering Process & Communication",
    status: "planned",
    summary: "Actionable review comments separating blocking correctness issues from style preferences.",
    moduleTitle: "Planned after pilot slice",
  },
];

export default function CurriculumPage() {
  return (
    <>
      <AppShell mode="public" />
      <main id="main-content" className="container">
        <div className="page-header">
          <div>
            <h1>Seven-Pillar Curriculum</h1>
            <p className="muted" style={{ margin: "6px 0 0" }}>
              Cleared TypeScript and .NET practice tracks for Junior and Mid engineers.
            </p>
          </div>
          <Link href="/sign-in" className="btn-primary">
            Sign In to Start
          </Link>
        </div>

        <Banner tone="lavender" title="Pilot scope transparency">
          In the local synthetic pilot, <strong>CR · Code Review</strong> is live and executable. Pillars marked{" "}
          <strong>Planned</strong> are shown for roadmap context and remain locked until cleared by the founder.
        </Banner>

        <section className="grid-2" aria-label="Curriculum pillars">
          {PILLARS.map((pillar) => {
            const active = pillar.status === "active";
            return (
              <article key={pillar.code} className="card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 10,
                  }}
                >
                  <span className="mono small" style={{ fontWeight: 700, color: "var(--bw-ink-600)" }}>
                    PILLAR {pillar.code}
                  </span>
                  <StatusPill tone={active ? "ok" : "neutral"}>
                    {active ? "Active in Pilot" : "Planned"}
                  </StatusPill>
                </div>
                <h2 style={{ marginBottom: 8 }}>{pillar.title}</h2>
                <p className="muted small" style={{ marginTop: 0, marginBottom: 14 }}>
                  {pillar.summary}
                </p>
                <div className="card-subtle" style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <span className="small">
                    <strong>Module:</strong> {pillar.moduleTitle}
                  </span>
                  {active ? (
                    <Link href="/sign-in" className="small" style={{ fontWeight: 700, color: "var(--bw-electric-text)" }}>
                      Sign in &rarr;
                    </Link>
                  ) : (
                    <span className="small muted">Unavailable</span>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </>
  );
}
