import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { StatusPill } from "@/components/StatusPill";

export default function HomePage() {
  return (
    <>
      <AppShell mode="public" />
      <main id="main-content" className="container">
        <div className="grid-dash" style={{ alignItems: "start", marginBottom: 24 }}>
          <section className="card" aria-labelledby="hero-title">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
              <StatusPill tone="lavender">Invite-only Local Pilot</StatusPill>
              <StatusPill tone="ok">Deterministic + Human Review</StatusPill>
            </div>
            <h1 id="hero-title" style={{ marginBottom: 12 }}>
              Practice senior code review and system judgment before production breaks.
            </h1>
            <p className="muted" style={{ marginTop: 0, marginBottom: 20 }}>
              Buildwise trains TypeScript and .NET engineers on realistic synthetic diffs, visual architecture lessons,
              and unseen baseline placements—scored deterministically with human qualitative review and zero AI score
              fabrication.
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link href="/sign-in" className="btn-primary">
                Accept Invite / Sign In
              </Link>
              <Link href="/curriculum" className="btn-secondary">
                Inspect 7-Pillar Curriculum
              </Link>
            </div>
          </section>

          <aside className="pane" aria-labelledby="preview-title">
            <div className="pane-head">
              <span id="preview-title" className="mono">
                Synthetic Preview · src/discount.ts
              </span>
              <span className="pill pill-ok">No private keys</span>
            </div>
            <table className="diff-table" aria-label="Illustrative boundary bug diff">
              <tbody>
                <tr>
                  <td className="ln-btn" style={{ cursor: "default" }}>
                    1
                  </td>
                  <td className="sig"> </td>
                  <td className="code-cell">
                    <code>export function applyDiscount(total: number): number &#123;</code>
                  </td>
                </tr>
                <tr className="row-del">
                  <td className="ln-btn" style={{ cursor: "default" }}>
                    2
                  </td>
                  <td className="sig">-</td>
                  <td className="code-cell">
                    <code>  if (total &gt;= 100) return total * 0.9;</code>
                  </td>
                </tr>
                <tr className="row-add">
                  <td className="ln-btn" style={{ cursor: "default" }}>
                    3
                  </td>
                  <td className="sig">+</td>
                  <td className="code-cell">
                    <code>  if (total &gt; 100) return total * 0.9;</code>
                  </td>
                </tr>
                <tr>
                  <td className="ln-btn" style={{ cursor: "default" }}>
                    4
                  </td>
                  <td className="sig"> </td>
                  <td className="code-cell">
                    <code>  return total;</code>
                  </td>
                </tr>
                <tr>
                  <td className="ln-btn" style={{ cursor: "default" }}>
                    5
                  </td>
                  <td className="sig"> </td>
                  <td className="code-cell">
                    <code>&#125;</code>
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="card-subtle" style={{ borderRadius: 0, borderLeft: 0, borderRight: 0, borderBottom: 0 }}>
              <strong className="small">Prompt:</strong>{" "}
              <span className="small muted">
                Explain the blocking requirement regression at exactly $100 and write the boundary regression test.
              </span>
            </div>
          </aside>
        </div>

        <section className="grid-3" aria-label="Pilot workflow highlights">
          <article className="card">
            <h2 style={{ marginBottom: 6 }}>1. Calibrated Placement</h2>
            <p className="muted small" style={{ margin: 0 }}>
              Fresh unseen A/B forms separate deterministic defect catch count from human design review (0–10), with
              explicit pending status until scored.
            </p>
          </article>
          <article className="card">
            <h2 style={{ marginBottom: 6 }}>2. Daily Diff Workbench</h2>
            <p className="muted small" style={{ margin: 0 }}>
              Keyboard-accessible line selection, editable findings with optimistic revision concurrency, draft resume,
              and idempotent one-way submission.
            </p>
          </article>
          <article className="card">
            <h2 style={{ marginBottom: 6 }}>3. Honest Mistake Map</h2>
            <p className="muted small" style={{ margin: 0 }}>
              Log structured post-feedback reflections across eight engineering categories and track first-attempt catch
              rates independently from retries.
            </p>
          </article>
        </section>
      </main>
    </>
  );
}
