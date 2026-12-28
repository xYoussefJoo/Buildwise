"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { DiffLineViewer, parseDiffLines } from "@/components/DiffLineViewer";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api, ApiError } from "@/lib/api";
import type { FindingInput, PlacementWorkspaceDto } from "@/lib/types";

export default function PlacementWorkspacePage() {
  const { placementId } = useParams<{ placementId: string }>();
  const router = useRouter();
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();

  const [workspace, setWorkspace] = useState<PlacementWorkspaceDto | null>(null);
  const [findings, setFindings] = useState<FindingInput[]>([]);
  const [designResponse, setDesignResponse] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [fromLine, setFromLine] = useState(1);
  const [toLine, setToLine] = useState(1);
  const [explanation, setExplanation] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [builderError, setBuilderError] = useState<string | null>(null);

  const [saveBanner, setSaveBanner] = useState<{ tone: "ok" | "danger" | "lavender"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const ws = await api.getPlacement(placementId);
      setWorkspace(ws);
      setFindings(ws.findings ?? []);
      setDesignResponse(ws.designResponse ?? "");
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load placement workspace.");
    } finally {
      setLoading(false);
    }
  }, [placementId]);

  useEffect(() => {
    if (profile) {
      void loadWorkspace();
    }
  }, [profile, loadWorkspace]);

  const lineCount = useMemo(() => {
    if (!workspace) return 1;
    return Math.max(1, parseDiffLines(workspace.file.diff).length);
  }, [workspace]);

  if (meLoading) {
    return (
      <>
        <AppShell mode="member" />
        <main id="main-content" className="container">
          <div className="card">
            <div className="skel" style={{ width: "40%" }} />
            <div className="skel" style={{ width: "90%" }} />
          </div>
        </main>
      </>
    );
  }

  if (meError || !profile) {
    return <AuthRequiredState error={meError} onRetry={reloadMe} />;
  }

  const isSubmitted = workspace ? workspace.status !== "assigned" : false;

  function addOrUpdateFinding(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace || isSubmitted) return;
    setBuilderError(null);

    if (fromLine < 1 || toLine < fromLine || toLine > lineCount) {
      setBuilderError(`Line range must stay between 1 and ${lineCount}.`);
      return;
    }
    const cleanExplanation = explanation.trim();
    if (!cleanExplanation || cleanExplanation.length > 4000) {
      setBuilderError("Provide an explanation (1–4000 characters).");
      return;
    }
    if (editingIndex === null && findings.length >= 20) {
      setBuilderError("Placement drafts are capped at 20 findings.");
      return;
    }

    const entry: FindingInput = {
      file: workspace.file.path,
      fromLine,
      toLine,
      category: "correctness",
      explanation: cleanExplanation,
    };

    if (editingIndex !== null) {
      setFindings((prev) => prev.map((item, idx) => (idx === editingIndex ? entry : item)));
      setEditingIndex(null);
    } else {
      setFindings((prev) => [...prev, entry]);
    }
    setExplanation("");
  }

  function startEditFinding(index: number) {
    const item = findings[index];
    if (!item) return;
    setEditingIndex(index);
    setFromLine(item.fromLine);
    setToLine(item.toLine);
    setExplanation(item.explanation);
    setBuilderError(null);
  }

  async function handleSaveDraft(): Promise<boolean> {
    if (!workspace || isSubmitted) return false;
    setSaveBanner(null);
    if (designResponse.length > 4000) {
      setSaveBanner({ tone: "danger", text: "Design response must be 4000 characters or fewer." });
      return false;
    }
    setSaving(true);
    try {
      const updated = await api.savePlacementDraft(placementId, findings, designResponse);
      setWorkspace(updated);
      setFindings(updated.findings);
      setDesignResponse(updated.designResponse);
      setSaveBanner({ tone: "ok", text: "Placement draft saved to SQLite." });
      return true;
    } catch (err) {
      setSaveBanner({
        tone: "danger",
        text: err instanceof ApiError ? err.detail : "Could not save placement draft.",
      });
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit() {
    if (!workspace || isSubmitted) return;
    setSaveBanner(null);
    if (!designResponse.trim()) {
      setSaveBanner({ tone: "danger", text: "Provide a design response before submitting." });
      return;
    }
    const saved = await handleSaveDraft();
    if (!saved) return;

    setSubmitting(true);
    try {
      await api.submitPlacement(placementId);
      router.push(`/placement/${placementId}/result`);
    } catch (err) {
      setSaveBanner({
        tone: "danger",
        text: err instanceof ApiError ? err.detail : "Failed to submit placement.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <div className="workspace-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h1 style={{ fontSize: "1.2rem" }}>
            Placement Workspace {workspace ? <span className="mono">({workspace.formId})</span> : null}
          </h1>
          {workspace ? (
            <StatusPill tone={isSubmitted ? "lavender" : "ok"} mono>
              {workspace.status}
            </StatusPill>
          ) : null}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => void handleSaveDraft()}
            disabled={loading || isSubmitted || saving || submitting}
          >
            {saving ? "Saving..." : "Save Draft"}
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => void handleSubmit()}
            disabled={loading || isSubmitted || saving || submitting}
          >
            {submitting ? "Submitting..." : "Submit Placement"}
          </button>
        </div>
      </div>

      <main id="main-content" className="container-wide">
        {loadError ? (
          <Banner
            tone="danger"
            title="Unable to load placement"
            action={
              <button type="button" className="btn-secondary" onClick={() => void loadWorkspace()}>
                Retry
              </button>
            }
          >
            {loadError}
          </Banner>
        ) : null}

        {isSubmitted ? (
          <Banner
            tone="lavender"
            title="Placement already submitted"
            action={
              <Link href={`/placement/${placementId}/result`} className="btn-primary">
                View Result
              </Link>
            }
          >
            Submitted placement responses are immutable and awaiting human design review.
          </Banner>
        ) : null}

        {saveBanner ? <Banner tone={saveBanner.tone}>{saveBanner.text}</Banner> : null}

        {loading || !workspace ? (
          <div className="card">
            <div className="skel" style={{ width: "50%" }} />
            <div className="skel" style={{ width: "90%" }} />
            <div className="skel" style={{ width: "75%" }} />
          </div>
        ) : (
          <div className="split-workspace">
            <section className="pane" aria-labelledby="pl-diff-head">
              <div className="pane-head">
                <span id="pl-diff-head" className="mono">
                  {workspace.file.path} ({lineCount} lines)
                </span>
                <span className="pill pill-lavender">category: correctness</span>
              </div>
              <div
                style={{
                  padding: "12px 14px",
                  background: "var(--bw-surface-canvas)",
                  borderBottom: "1px solid var(--bw-border-subtle)",
                  fontSize: 13.5,
                }}
              >
                <strong>Brief:</strong> {workspace.brief}
              </div>
              <DiffLineViewer
                file={workspace.file}
                selectedFrom={fromLine}
                selectedTo={toLine}
                onSelectRange={(f, t) => {
                  setFromLine(f);
                  setToLine(t);
                }}
                findings={findings}
                disabled={isSubmitted}
              />
            </section>

            <section style={{ display: "grid", gap: 16 }}>
              <div className="card">
                <h2 style={{ marginBottom: 10 }}>
                  {editingIndex !== null ? `Edit Finding #${editingIndex + 1}` : "Add Correctness Finding"}
                </h2>
                <form onSubmit={addOrUpdateFinding} noValidate>
                  <div className="grid-2">
                    <div className="field">
                      <label htmlFor="pl-from">From line</label>
                      <input
                        id="pl-from"
                        type="number"
                        min={1}
                        max={lineCount}
                        value={fromLine}
                        disabled={isSubmitted}
                        onChange={(e) => setFromLine(Number(e.target.value) || 1)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="pl-to">To line</label>
                      <input
                        id="pl-to"
                        type="number"
                        min={1}
                        max={lineCount}
                        value={toLine}
                        disabled={isSubmitted}
                        onChange={(e) => setToLine(Number(e.target.value) || 1)}
                      />
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="pl-exp">
                      Explanation <span aria-hidden="true">*</span>
                    </label>
                    <textarea
                      id="pl-exp"
                      value={explanation}
                      disabled={isSubmitted}
                      placeholder="Explain the correctness defect and expected behavior..."
                      onChange={(e) => setExplanation(e.target.value)}
                      aria-invalid={!!builderError}
                      aria-describedby={builderError ? "pl-builder-err" : undefined}
                    />
                    {builderError ? (
                      <p id="pl-builder-err" className="field-error" role="alert">
                        {builderError}
                      </p>
                    ) : null}
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button type="submit" className="btn-secondary" disabled={isSubmitted}>
                      {editingIndex !== null ? "Update finding" : "Add finding to draft"}
                    </button>
                    {editingIndex !== null ? (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          setEditingIndex(null);
                          setExplanation("");
                          setBuilderError(null);
                        }}
                      >
                        Cancel edit
                      </button>
                    ) : null}
                  </div>
                </form>

                <hr style={{ border: 0, borderTop: "1px solid var(--bw-border-subtle)", margin: "16px 0" }} />

                <h3 style={{ marginBottom: 8 }}>Draft Findings ({findings.length} / 20)</h3>
                {findings.length === 0 ? (
                  <p className="muted small" style={{ margin: 0 }}>
                    No correctness findings added yet. Select a line in the diff to populate lines.
                  </p>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    {findings.map((f, idx) => (
                      <div key={`${f.file}-${f.fromLine}-${f.toLine}-${idx}`} className="card-subtle">
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 8,
                            marginBottom: 4,
                          }}
                        >
                          <span className="mono small" style={{ fontWeight: 700 }}>
                            {f.file} L{f.fromLine}
                            {f.toLine !== f.fromLine ? `–${f.toLine}` : ""} · {f.category}
                          </span>
                          {!isSubmitted ? (
                            <div style={{ display: "flex", gap: 6 }}>
                              <button type="button" className="btn-secondary" onClick={() => startEditFinding(idx)}>
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn-danger"
                                onClick={() => {
                                  setFindings((prev) => prev.filter((_, i) => i !== idx));
                                  if (editingIndex === idx) setEditingIndex(null);
                                }}
                              >
                                Remove
                              </button>
                            </div>
                          ) : null}
                        </div>
                        <p className="small" style={{ margin: 0 }}>
                          {f.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card">
                <div className="field" style={{ marginBottom: 0 }}>
                  <label htmlFor="pl-design">
                    Concurrency &amp; Design Response (required before submit) <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="pl-design"
                    maxLength={4000}
                    value={designResponse}
                    disabled={isSubmitted}
                    placeholder="Explain how to prevent lost updates when two concurrent requests modify the same stock..."
                    onChange={(e) => setDesignResponse(e.target.value)}
                  />
                  <div className="small muted mono" style={{ marginTop: 4 }}>
                    {designResponse.length} / 4000 characters
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  );
}
