"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import { AppShell, isStaffRole } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api, ApiError } from "@/lib/api";
import type { AdminContentItemDto, AdminReviewItemDto } from "@/lib/types";

const SYNTHETIC_IDS = [
  "sample",
  "pagination-ts-junior",
  "pagination-ts-mid",
  "pagination-dotnet-junior",
  "pagination-dotnet-mid",
];

export default function AdminConsolePage() {
  const { profile, loading: meLoading, error: meError, reload: reloadMe } = useMemberProfile();

  const [reviews, setReviews] = useState<AdminReviewItemDto[]>([]);
  const [contentItems, setContentItems] = useState<AdminContentItemDto[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{ tone: "ok" | "danger" | "lavender"; text: string } | null>(null);

  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [scoreValue, setScoreValue] = useState<string>("1");
  const [feedbackText, setFeedbackText] = useState("");
  const [reasonText, setReasonText] = useState("");
  const [scoreError, setScoreError] = useState<string | null>(null);
  const [submittingScore, setSubmittingScore] = useState(false);

  const [importStableId, setImportStableId] = useState("sample");
  const [busyContentId, setBusyContentId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const isStaff = isStaffRole(profile?.role);
  const isAdminOrFounder = profile?.role === "admin" || profile?.role === "founder";

  const loadAdminData = useCallback(async () => {
    if (!profile || !isStaffRole(profile.role)) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const reviewPromise = api.adminReviews();
      const contentPromise =
        profile.role === "admin" || profile.role === "founder"
          ? api.adminContent()
          : Promise.resolve({ items: [] as AdminContentItemDto[] });
      const [revRes, contentRes] = await Promise.all([reviewPromise, contentPromise]);
      setReviews(revRes.items);
      setContentItems(contentRes.items);
      setSelectedReviewId((prev) => prev ?? revRes.items[0]?.id ?? null);
    } catch (err) {
      setDataError(err instanceof ApiError ? err.detail : "Could not load reviewer/admin data.");
    } finally {
      setLoadingData(false);
    }
  }, [profile]);

  useEffect(() => {
    if (profile && isStaff) {
      void loadAdminData();
    } else if (profile) {
      setLoadingData(false);
    }
  }, [profile, isStaff, loadAdminData]);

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

  if (!isStaff) {
    return (
      <>
        <AppShell mode="member" profile={profile} />
        <main id="main-content" className="container-narrow">
          <Banner tone="danger" title="403 permission_denied">
            Role <code className="mono">{profile.role}</code> cannot access <code className="mono">/admin</code>{" "}
            reviewer scoring or content governance routes.
          </Banner>
          <div className="card">
            <h1 style={{ marginBottom: 8 }}>Reviewer &amp; Admin Access Required</h1>
            <p className="muted" style={{ marginTop: 0, marginBottom: 16 }}>
              Admin controls never render in standard member navigation. Sign in with a reviewer, admin, or founder test
              token to inspect human review queues or content publishing.
            </p>
            <Link href="/app" className="btn-primary">
              Return to Member Dashboard
            </Link>
          </div>
        </main>
      </>
    );
  }

  const selectedReview = reviews.find((r) => r.id === selectedReviewId) ?? reviews[0] ?? null;
  const maxScore = selectedReview?.kind === "placement" ? 10 : 2;

  async function handleScoreSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedReview) return;
    setScoreError(null);
    setActionBanner(null);

    const parsed = Number(scoreValue);
    if (!Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0 || parsed > maxScore) {
      setScoreError(
        selectedReview.kind === "placement"
          ? "Placement score must be an integer from 0 to 10."
          : "Daily Diff score must be an integer from 0 to 2.",
      );
      return;
    }
    if (!feedbackText.trim() || !reasonText.trim()) {
      setScoreError("Provide both learner feedback and an audit reason.");
      return;
    }

    setSubmittingScore(true);
    try {
      await api.scoreReview(selectedReview.id, {
        score: parsed,
        feedback: feedbackText.trim(),
        reason: reasonText.trim(),
      });
      setActionBanner({
        tone: "ok",
        text: `Recorded score ${parsed}/${maxScore} for ${selectedReview.title}.`,
      });
      setFeedbackText("");
      setReasonText("");
      await loadAdminData();
    } catch (err) {
      setScoreError(err instanceof ApiError ? err.detail : "Failed to submit review score.");
    } finally {
      setSubmittingScore(false);
    }
  }

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    const id = importStableId.trim();
    if (!id) return;
    setImporting(true);
    setActionBanner(null);
    try {
      await api.importContent(id);
      setActionBanner({
        tone: "ok",
        text: `Staged synthetic exercise "${id}" via POST /api/v1/admin/import.`,
      });
      await loadAdminData();
    } catch (err) {
      setActionBanner({
        tone: "danger",
        text: err instanceof ApiError ? err.detail : "Import failed.",
      });
    } finally {
      setImporting(false);
    }
  }

  async function handleContentAction(stableId: string, action: "approve" | "publish" | "unpublish") {
    setBusyContentId(`${stableId}:${action}`);
    setActionBanner(null);
    try {
      await api.contentAction(stableId, action);
      setActionBanner({
        tone: "ok",
        text: `Executed ${action} on "${stableId}".`,
      });
      await loadAdminData();
    } catch (err) {
      setActionBanner({
        tone: "danger",
        text: err instanceof ApiError ? err.detail : `Action ${action} failed for ${stableId}.`,
      });
    } finally {
      setBusyContentId(null);
    }
  }

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container">
        <div className="page-header">
          <div>
            <h1>Reviewer Queue &amp; Content Governance</h1>
            <p className="muted" style={{ margin: "6px 0 0" }}>
              Role-scoped workspace (<code className="mono">role: {profile.role}</code>). All scoring and publish
              transitions require an audit reason or explicit approval.
            </p>
          </div>
          <button type="button" className="btn-secondary" onClick={() => void loadAdminData()} disabled={loadingData}>
            Refresh Queue
          </button>
        </div>

        {dataError ? <Banner tone="danger">{dataError}</Banner> : null}
        {actionBanner ? <Banner tone={actionBanner.tone}>{actionBanner.text}</Banner> : null}

        {/* Human Review Queue */}
        <section className="grid-dash" style={{ marginBottom: 20, alignItems: "start" }} aria-label="Human review queue">
          <div className="card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 8,
                marginBottom: 12,
              }}
            >
              <h2>Review Queue ({reviews.length})</h2>
              <StatusPill tone="lavender">0–2 dailyDiff · 0–10 placement</StatusPill>
            </div>

            {loadingData && reviews.length === 0 ? (
              <div>
                <div className="skel" style={{ width: "70%" }} />
                <div className="skel" style={{ width: "90%" }} />
              </div>
            ) : reviews.length === 0 ? (
              <div className="empty-box">No pending or historical submissions in the review queue.</div>
            ) : (
              <div style={{ display: "grid", gap: 10 }}>
                {reviews.map((item) => {
                  const active = selectedReview?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSelectedReviewId(item.id);
                        setScoreValue(item.kind === "placement" ? "6" : "1");
                        setScoreError(null);
                      }}
                      className="card-subtle"
                      style={{
                        textAlign: "left",
                        cursor: "pointer",
                        borderColor: active ? "var(--bw-electric-text)" : undefined,
                        background: active ? "var(--bw-electric-tint)" : undefined,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          flexWrap: "wrap",
                          marginBottom: 4,
                        }}
                      >
                        <strong className="mono small">{item.title}</strong>
                        <StatusPill tone={item.status === "scored" ? "ok" : "warn"} mono>
                          {item.kind} · {item.status}
                        </StatusPill>
                      </div>
                      <div className="small muted mono">
                        id: {item.id.slice(0, 12)}… · findings: {item.findings.length}
                        {item.designResponse ? " · includes designResponse" : ""}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card">
            <h2 style={{ marginBottom: 10 }}>Inspect &amp; Score Submission</h2>
            {!selectedReview ? (
              <div className="empty-box">Select a submission from the queue to inspect findings and score.</div>
            ) : (
              <>
                <div className="card-subtle" style={{ marginBottom: 14 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <strong className="mono">{selectedReview.title}</strong>
                    <StatusPill tone="lavender" mono>
                      {selectedReview.kind} (0–{maxScore})
                    </StatusPill>
                  </div>

                  <h3 className="small" style={{ marginBottom: 6 }}>
                    Submitted Findings ({selectedReview.findings.length})
                  </h3>
                  {selectedReview.findings.length === 0 ? (
                    <p className="small muted" style={{ margin: "0 0 8px" }}>
                      No findings submitted.
                    </p>
                  ) : (
                    <div style={{ display: "grid", gap: 6, marginBottom: 10 }}>
                      {selectedReview.findings.map((f, idx) => (
                        <div
                          key={`${f.file}-${f.fromLine}-${idx}`}
                          style={{
                            padding: "8px 10px",
                            background: "#FFFFFF",
                            border: "1px solid var(--bw-border-subtle)",
                            borderRadius: 6,
                          }}
                        >
                          <div className="mono small" style={{ fontWeight: 700 }}>
                            {f.file} L{f.fromLine}
                            {f.toLine !== f.fromLine ? `–${f.toLine}` : ""} · {f.category}
                          </div>
                          <p className="small" style={{ margin: "2px 0 0" }}>
                            {f.explanation}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedReview.designResponse ? (
                    <div>
                      <h3 className="small" style={{ marginBottom: 4 }}>
                        Design Response
                      </h3>
                      <p
                        className="small"
                        style={{
                          margin: 0,
                          padding: "8px 10px",
                          background: "#FFFFFF",
                          border: "1px solid var(--bw-border-subtle)",
                          borderRadius: 6,
                          whiteSpace: "pre-wrap",
                        }}
                      >
                        {selectedReview.designResponse}
                      </p>
                    </div>
                  ) : null}
                </div>

                <form onSubmit={handleScoreSubmit} noValidate>
                  <div className="field">
                    <label htmlFor="rev-score">
                      Rubric Score (0–{maxScore} for {selectedReview.kind}) <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="rev-score"
                      type="number"
                      min={0}
                      max={maxScore}
                      step={1}
                      value={scoreValue}
                      onChange={(e) => setScoreValue(e.target.value)}
                      aria-invalid={!!scoreError}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="rev-feedback">
                      Learner Feedback <span aria-hidden="true">*</span>
                    </label>
                    <textarea
                      id="rev-feedback"
                      value={feedbackText}
                      placeholder="Clear explanation of strengths, missed boundary conditions, and test quality..."
                      onChange={(e) => setFeedbackText(e.target.value)}
                      aria-invalid={!!scoreError}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="rev-reason">
                      Audit Reason <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="rev-reason"
                      type="text"
                      value={reasonText}
                      placeholder="Initial human rubric review"
                      onChange={(e) => setReasonText(e.target.value)}
                      aria-invalid={!!scoreError}
                      aria-describedby={scoreError ? "rev-score-err" : undefined}
                    />
                    {scoreError ? (
                      <p id="rev-score-err" className="field-error" role="alert">
                        {scoreError}
                      </p>
                    ) : null}
                  </div>
                  <button type="submit" className="btn-primary" disabled={submittingScore}>
                    {submittingScore ? "Submitting score..." : "Submit Final Score"}
                  </button>
                </form>
              </>
            )}
          </div>
        </section>

        {/* Admin Content Governance & Import */}
        {isAdminOrFounder ? (
          <section className="card" aria-labelledby="content-gov-head">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                gap: 12,
                flexWrap: "wrap",
                marginBottom: 16,
              }}
            >
              <div>
                <h2 id="content-gov-head">Synthetic Exercise Import &amp; Publication Lifecycle</h2>
                <p className="small muted" style={{ margin: "4px 0 0" }}>
                  Stage synthetic content via <code className="mono">POST /api/v1/admin/import</code>, then approve,
                  publish, or unpublish.
                </p>
              </div>
              <form onSubmit={handleImport} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <label htmlFor="import-stable-id" className="sr-only">
                  Synthetic stableId
                </label>
                <input
                  id="import-stable-id"
                  type="text"
                  list="synthetic-ids"
                  className="mono"
                  value={importStableId}
                  onChange={(e) => setImportStableId(e.target.value)}
                  style={{ width: 240 }}
                />
                <datalist id="synthetic-ids">
                  {SYNTHETIC_IDS.map((id) => (
                    <option key={id} value={id} />
                  ))}
                </datalist>
                <button type="submit" className="btn-primary" disabled={importing}>
                  {importing ? "Staging..." : "Stage Synthetic Import"}
                </button>
              </form>
            </div>

            {contentItems.length === 0 ? (
              <div className="empty-box">No staged or managed content records returned yet.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th scope="col">Stable ID</th>
                      <th scope="col">Version</th>
                      <th scope="col">Title</th>
                      <th scope="col">Status</th>
                      <th scope="col">Lifecycle Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contentItems.map((c) => (
                      <tr key={`${c.stableId}-${c.version}`}>
                        <td className="mono" style={{ fontWeight: 700 }}>
                          {c.stableId}
                        </td>
                        <td className="mono">v{c.version}</td>
                        <td>{c.title}</td>
                        <td>
                          <StatusPill
                            tone={
                              c.status === "published"
                                ? "ok"
                                : c.status === "approved"
                                  ? "lavender"
                                  : "neutral"
                            }
                            mono
                          >
                            {c.status}
                          </StatusPill>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            {c.status === "unpublished" ? (
                              <button
                                type="button"
                                className="btn-secondary"
                                disabled={busyContentId !== null}
                                onClick={() => {
                                  setImportStableId(c.stableId);
                                  void api
                                    .importContent(c.stableId)
                                    .then(() => {
                                      setActionBanner({
                                        tone: "ok",
                                        text: `Restaged "${c.stableId}" as draft.`,
                                      });
                                      return loadAdminData();
                                    })
                                    .catch((err) => {
                                      setActionBanner({
                                        tone: "danger",
                                        text: err instanceof ApiError ? err.detail : "Stage failed.",
                                      });
                                    });
                                }}
                              >
                                Stage Draft
                              </button>
                            ) : null}
                            <button
                              type="button"
                              className="btn-secondary"
                              disabled={busyContentId !== null || c.status !== "draft"}
                              onClick={() => void handleContentAction(c.stableId, "approve")}
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              className="btn-primary"
                              disabled={busyContentId !== null || c.status !== "approved"}
                              onClick={() => void handleContentAction(c.stableId, "publish")}
                            >
                              Publish
                            </button>
                            <button
                              type="button"
                              className="btn-secondary"
                              disabled={busyContentId !== null || c.status !== "published"}
                              onClick={() => void handleContentAction(c.stableId, "unpublish")}
                            >
                              Unpublish
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : (
          <Banner tone="lavender" title="Reviewer scope active">
            Your role is <code className="mono">{profile.role}</code>. Content import, approval, and publish controls
            are restricted to admin/founder accounts.
          </Banner>
        )}
      </main>
    </>
  );
}
