"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { DiffLineViewer, parseDiffLines } from "@/components/DiffLineViewer";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api, ApiError } from "@/lib/api";
import type {
  AttemptDto,
  ContentProjectionDto,
  FindingCategory,
  FindingInput,
} from "@/lib/types";

const CATEGORIES: FindingCategory[] = [
  "bug",
  "correctness",
  "reliability",
  "performance",
  "security",
  "maintainability",
  "other",
];

type MobilePane = "files" | "diff" | "findings";

export default function DailyDiffReviewPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const router = useRouter();
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();

  const [attempt, setAttempt] = useState<AttemptDto | null>(null);
  const [content, setContent] = useState<ContentProjectionDto | null>(null);
  const [contentUnavailable, setContentUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeFileIndex, setActiveFileIndex] = useState(0);
  const [mobilePane, setMobilePane] = useState<MobilePane>("diff");

  const [findings, setFindings] = useState<FindingInput[]>([]);
  const [revision, setRevision] = useState(0);
  const [dirty, setDirty] = useState(false);

  const [fromLine, setFromLine] = useState(1);
  const [toLine, setToLine] = useState(1);
  const [category, setCategory] = useState<FindingCategory>("correctness");
  const [explanation, setExplanation] = useState("");
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [builderError, setBuilderError] = useState<string | null>(null);

  const [statusBanner, setStatusBanner] = useState<{
    tone: "ok" | "lavender" | "warn" | "danger";
    title?: string;
    text: string;
  } | null>(null);
  const [conflictDetected, setConflictDetected] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submitKeyRef = useRef<string | null>(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setContentUnavailable(false);
    setConflictDetected(false);

    try {
      const att = await api.getAttempt(attemptId);
      setAttempt(att);
      setRevision(att.revision);
      setFindings(
        att.findings.map((f) => ({
          file: f.file,
          fromLine: f.fromLine,
          toLine: f.toLine,
          category: f.category,
          explanation: f.explanation,
        })),
      );
      setDirty(false);

      try {
        const proj = await api.getAttemptContent(attemptId);
        setContent(proj);
      } catch (contentErr) {
        if (contentErr instanceof ApiError && contentErr.status === 409) {
          setContent(null);
          setContentUnavailable(true);
        } else {
          throw contentErr;
        }
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load attempt workspace.");
    } finally {
      setLoading(false);
    }
  }, [attemptId]);

  useEffect(() => {
    if (profile) {
      void loadWorkspace();
    }
  }, [profile, loadWorkspace]);

  const files = content?.files ?? [];
  const activeFile = files[activeFileIndex] ?? null;
  const activeFileLines = useMemo(
    () => (activeFile ? Math.max(1, parseDiffLines(activeFile.diff).length) : 1),
    [activeFile],
  );

  if (meLoading) {
    return (
      <>
        <AppShell mode="member" />
        <main id="main-content" className="container-wide">
          <div className="card">
            <div className="skel" style={{ width: "40%" }} />
            <div className="skel" style={{ width: "85%" }} />
          </div>
        </main>
      </>
    );
  }

  if (meError || !profile) {
    return <AuthRequiredState error={meError} onRetry={reloadMe} />;
  }

  const isSubmitted = attempt ? attempt.status !== "draft" || attempt.submittedAt !== null : false;
  const isReadOnly = isSubmitted || contentUnavailable || conflictDetected;

  function selectFile(index: number) {
    setActiveFileIndex(index);
    setFromLine(1);
    setToLine(1);
    setMobilePane("diff");
  }

  function handleAddOrUpdateFinding(e: React.FormEvent) {
    e.preventDefault();
    if (!activeFile || isReadOnly) return;
    setBuilderError(null);

    if (fromLine < 1 || toLine < fromLine || toLine > activeFileLines) {
      setBuilderError(`Line range must be between 1 and ${activeFileLines} for ${activeFile.path}.`);
      return;
    }

    const cleanExplanation = explanation.trim();
    if (!cleanExplanation || cleanExplanation.length > 4000) {
      setBuilderError("Explanation is required (1–4000 characters). Include your proposed regression test.");
      return;
    }

    if (editingIndex === null && findings.length >= 200) {
      setBuilderError("Drafts cannot exceed 200 findings.");
      return;
    }

    const nextFinding: FindingInput = {
      file: activeFile.path,
      fromLine,
      toLine,
      category,
      explanation: cleanExplanation,
    };

    if (editingIndex !== null) {
      setFindings((prev) => prev.map((item, idx) => (idx === editingIndex ? nextFinding : item)));
      setEditingIndex(null);
      setStatusBanner({ tone: "lavender", text: "Finding updated locally. Save draft to sync revision." });
    } else {
      setFindings((prev) => [...prev, nextFinding]);
      setStatusBanner({ tone: "lavender", text: "Finding added locally. Save draft to sync revision." });
    }

    setDirty(true);
    setExplanation("");
  }

  function handleEditFinding(index: number) {
    const item = findings[index];
    if (!item || isReadOnly) return;
    const fileIdx = files.findIndex((f) => f.path === item.file);
    if (fileIdx >= 0) {
      setActiveFileIndex(fileIdx);
    }
    setEditingIndex(index);
    setFromLine(item.fromLine);
    setToLine(item.toLine);
    setCategory((CATEGORIES.includes(item.category as FindingCategory) ? item.category : "other") as FindingCategory);
    setExplanation(item.explanation);
    setBuilderError(null);
    setMobilePane("findings");
  }

  function handleDeleteFinding(index: number) {
    if (isReadOnly) return;
    setFindings((prev) => prev.filter((_, idx) => idx !== index));
    if (editingIndex === index) {
      setEditingIndex(null);
      setExplanation("");
    } else if (editingIndex !== null && editingIndex > index) {
      setEditingIndex(editingIndex - 1);
    }
    setDirty(true);
    setStatusBanner({ tone: "lavender", text: "Finding removed locally. Save draft to sync revision." });
  }

  async function saveDraftNow(): Promise<{ ok: boolean; revision: number }> {
    if (!attempt || isSubmitted || contentUnavailable) {
      return { ok: false, revision };
    }
    setSaving(true);
    setStatusBanner(null);
    try {
      const updated = await api.saveAttemptDraft(attemptId, findings, revision);
      setAttempt(updated);
      setRevision(updated.revision);
      setFindings(
        updated.findings.map((f) => ({
          file: f.file,
          fromLine: f.fromLine,
          toLine: f.toLine,
          category: f.category,
          explanation: f.explanation,
        })),
      );
      setDirty(false);
      setConflictDetected(false);
      setStatusBanner({
        tone: "ok",
        text: `Draft saved cleanly (revision ${updated.revision}).`,
      });
      return { ok: true, revision: updated.revision };
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setConflictDetected(true);
        setStatusBanner({
          tone: "warn",
          title: "Revision conflict (409)",
          text: "This attempt was updated or submitted in another session. Reload the latest server state before continuing.",
        });
      } else {
        setStatusBanner({
          tone: "danger",
          text: err instanceof ApiError ? err.detail : "Failed to save draft.",
        });
      }
      return { ok: false, revision };
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit() {
    if (!attempt || isReadOnly) return;

    let currentRevision = revision;
    if (dirty) {
      const saved = await saveDraftNow();
      if (!saved.ok) return;
      currentRevision = saved.revision;
    }

    if (!submitKeyRef.current) {
      submitKeyRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `submit-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    setSubmitting(true);
    setStatusBanner(null);
    try {
      await api.submitAttempt(attemptId, submitKeyRef.current, currentRevision);
      submitKeyRef.current = null;
      router.push(`/app/attempts/${attemptId}/result`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setConflictDetected(true);
        setStatusBanner({
          tone: "warn",
          title: "Submission conflict (409)",
          text: "Attempt revision changed or was already submitted. Reload to inspect current status.",
        });
      } else {
        setStatusBanner({
          tone: "danger",
          text: err instanceof ApiError ? err.detail : "Submit failed. Retry with the same key.",
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <div className="workspace-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h1 style={{ fontSize: "1.18rem" }}>
            {content ? content.title : attempt ? `Daily Diff: ${attempt.contentStableId}` : "Daily Diff Workspace"}
          </h1>
          {attempt ? (
            <>
              <StatusPill tone={isSubmitted ? "lavender" : "ok"} mono>
                {attempt.status}
              </StatusPill>
              <StatusPill tone="neutral" mono>
                rev {revision} · #{attempt.attemptOrdinal}
              </StatusPill>
              {dirty && !isSubmitted ? <StatusPill tone="warn">Unsaved edits</StatusPill> : null}
            </>
          ) : null}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {isSubmitted ? (
            <Link href={`/app/attempts/${attemptId}/result`} className="btn-primary">
              Open Result &amp; Reflection
            </Link>
          ) : (
            <>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => void saveDraftNow()}
                disabled={loading || isReadOnly || saving || submitting}
              >
                {saving ? "Saving..." : "Save Draft"}
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => void handleSubmit()}
                disabled={loading || isReadOnly || saving || submitting}
              >
                {submitting ? "Submitting..." : "Submit Review"}
              </button>
            </>
          )}
        </div>
      </div>

      <main id="main-content" className="container-wide">
        {loadError ? (
          <Banner
            tone="danger"
            title="Could not open attempt"
            action={
              <button type="button" className="btn-secondary" onClick={() => void loadWorkspace()}>
                Reload
              </button>
            }
          >
            {loadError}
          </Banner>
        ) : null}

        {contentUnavailable ? (
          <Banner tone="warn" title="Pinned content unavailable (409)">
            The pinned content version for this attempt cannot be resolved right now. Your saved findings remain
            preserved below without substitution.
          </Banner>
        ) : null}

        {isSubmitted ? (
          <Banner
            tone="lavender"
            title="Submitted review (read-only)"
            action={
              <Link href={`/app/attempts/${attemptId}/result`} className="btn-primary">
                View Results
              </Link>
            }
          >
            This attempt has been submitted and cannot be edited. Deterministic catch counts are ready on the results
            page.
          </Banner>
        ) : null}

        {statusBanner ? (
          <Banner
            tone={statusBanner.tone}
            title={statusBanner.title}
            action={
              conflictDetected ? (
                <button type="button" className="btn-primary" onClick={() => void loadWorkspace()}>
                  Reload Latest Draft
                </button>
              ) : undefined
            }
          >
            {statusBanner.text}
          </Banner>
        ) : null}

        {loading || !attempt ? (
          <div className="card">
            <div className="skel" style={{ width: "45%" }} />
            <div className="skel" style={{ width: "90%" }} />
            <div className="skel" style={{ width: "70%" }} />
          </div>
        ) : (
          <>
            <div className="mobile-pane-tabs" role="tablist" aria-label="Workspace panes">
              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === "files"}
                className="mobile-pane-tab"
                onClick={() => setMobilePane("files")}
              >
                Files ({files.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === "diff"}
                className="mobile-pane-tab"
                onClick={() => setMobilePane("diff")}
              >
                Diff Viewer
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === "findings"}
                className="mobile-pane-tab"
                onClick={() => setMobilePane("findings")}
              >
                Findings ({findings.length})
              </button>
            </div>

            <div className="diff-layout">
              {/* Pane 1: File Navigator */}
              <aside
                className={`pane${mobilePane !== "files" ? " pane-hidden-mobile" : ""}`}
                aria-label="Changed files"
              >
                <div className="pane-head">
                  <span>Changed Files</span>
                  <span className="mono">{files.length}</span>
                </div>
                {files.length === 0 ? (
                  <div className="empty-box" style={{ margin: 12 }}>
                    No files available.
                  </div>
                ) : (
                  <ul className="file-list">
                    {files.map((file, idx) => {
                      const count = findings.filter((f) => f.file === file.path).length;
                      return (
                        <li key={file.path}>
                          <button
                            type="button"
                            className="file-btn"
                            aria-current={idx === activeFileIndex ? "true" : undefined}
                            onClick={() => selectFile(idx)}
                          >
                            <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{file.path}</span>
                            {count > 0 ? <span className="pill pill-lavender mono">{count}</span> : null}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </aside>

              {/* Pane 2: Keyboard-accessible Diff Viewer */}
              <section
                className={`pane${mobilePane !== "diff" ? " pane-hidden-mobile" : ""}`}
                aria-labelledby="diff-pane-title"
              >
                <div className="pane-head">
                  <span id="diff-pane-title" className="mono">
                    {activeFile ? `${activeFile.path} (${activeFileLines} lines)` : "Diff"}
                  </span>
                  <span className="small" style={{ color: "#D1D5DB" }}>
                    Arrow keys + Enter / Shift+Enter to select lines
                  </span>
                </div>
                {content ? (
                  <div
                    style={{
                      padding: "12px 14px",
                      background: "var(--bw-surface-canvas)",
                      borderBottom: "1px solid var(--bw-border-subtle)",
                      fontSize: 13.5,
                    }}
                  >
                    <strong>Brief:</strong> {content.brief}
                  </div>
                ) : null}

                {activeFile ? (
                  <DiffLineViewer
                    file={activeFile}
                    selectedFrom={fromLine}
                    selectedTo={toLine}
                    onSelectRange={(f, t) => {
                      setFromLine(f);
                      setToLine(t);
                    }}
                    findings={findings}
                    disabled={isReadOnly}
                  />
                ) : (
                  <div className="empty-box" style={{ margin: 16 }}>
                    Select a file or reload workspace to inspect the diff.
                  </div>
                )}
              </section>

              {/* Pane 3: Editable Findings Builder */}
              <section
                className={`pane${mobilePane !== "findings" ? " pane-hidden-mobile" : ""}`}
                aria-labelledby="builder-pane-title"
              >
                <div className="pane-head">
                  <span id="builder-pane-title">
                    {editingIndex !== null ? `Edit Finding #${editingIndex + 1}` : "Finding Builder"}
                  </span>
                  <span className="mono">{findings.length} saved</span>
                </div>

                <div style={{ padding: 16 }}>
                  <form onSubmit={handleAddOrUpdateFinding} noValidate>
                    <div className="field">
                      <label htmlFor="f-file">File</label>
                      <input
                        id="f-file"
                        type="text"
                        className="mono"
                        readOnly
                        value={activeFile?.path ?? "unavailable"}
                      />
                    </div>

                    <div className="grid-2" style={{ gap: 10 }}>
                      <div className="field">
                        <label htmlFor="f-from">From line</label>
                        <input
                          id="f-from"
                          type="number"
                          min={1}
                          max={activeFileLines}
                          value={fromLine}
                          disabled={isReadOnly}
                          onChange={(e) => setFromLine(Number(e.target.value) || 1)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="f-to">To line</label>
                        <input
                          id="f-to"
                          type="number"
                          min={1}
                          max={activeFileLines}
                          value={toLine}
                          disabled={isReadOnly}
                          onChange={(e) => setToLine(Number(e.target.value) || 1)}
                        />
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="f-cat">Category</label>
                      <select
                        id="f-cat"
                        value={category}
                        disabled={isReadOnly}
                        onChange={(e) => setCategory(e.target.value as FindingCategory)}
                      >
                        {CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <label htmlFor="f-exp">
                        Explanation &amp; regression test <span aria-hidden="true">*</span>
                      </label>
                      <textarea
                        id="f-exp"
                        maxLength={4000}
                        disabled={isReadOnly}
                        value={explanation}
                        placeholder="Describe the blocking defect, impact, fix, and regression test..."
                        onChange={(e) => setExplanation(e.target.value)}
                        aria-invalid={!!builderError}
                        aria-describedby={builderError ? "f-builder-err" : undefined}
                      />
                      {builderError ? (
                        <p id="f-builder-err" className="field-error" role="alert">
                          {builderError}
                        </p>
                      ) : null}
                    </div>

                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
                      <button type="submit" className="btn-primary" disabled={isReadOnly} style={{ flex: 1 }}>
                        {editingIndex !== null ? "Update Finding" : "Add Finding"}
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
                          Cancel
                        </button>
                      ) : null}
                    </div>
                  </form>

                  <hr style={{ border: 0, borderTop: "1px solid var(--bw-border-subtle)", margin: "14px 0" }} />

                  <h2 style={{ fontSize: "0.95rem", marginBottom: 10 }}>
                    Draft Findings ({findings.length})
                  </h2>

                  {findings.length === 0 ? (
                    <div className="empty-box" style={{ padding: 18 }}>
                      No findings recorded yet. Select a diff line to populate line bounds and add a finding.
                    </div>
                  ) : (
                    <div style={{ display: "grid", gap: 10 }}>
                      {findings.map((item, idx) => (
                        <article key={`${item.file}-${item.fromLine}-${item.toLine}-${idx}`} className="card-subtle">
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 8,
                              flexWrap: "wrap",
                              marginBottom: 6,
                            }}
                          >
                            <span className="mono small" style={{ fontWeight: 700 }}>
                              #{idx + 1} · {item.file} L{item.fromLine}
                              {item.toLine !== item.fromLine ? `–${item.toLine}` : ""}
                            </span>
                            <StatusPill tone="lavender" mono>
                              {item.category}
                            </StatusPill>
                          </div>
                          <p className="small" style={{ margin: "0 0 8px", whiteSpace: "pre-wrap" }}>
                            {item.explanation}
                          </p>
                          {!isReadOnly ? (
                            <div style={{ display: "flex", gap: 8 }}>
                              <button
                                type="button"
                                className="btn-secondary"
                                onClick={() => handleEditFinding(idx)}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="btn-danger"
                                onClick={() => handleDeleteFinding(idx)}
                              >
                                Remove
                              </button>
                            </div>
                          ) : null}
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </main>
    </>
  );
}
