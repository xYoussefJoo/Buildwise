"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { StatusPill } from "@/components/StatusPill";
import { api } from "@/lib/api";
import type { Level, Track } from "@/lib/types";

export default function OnboardingPage() {
  const { profile, setProfile, loading, error, reload } = useMemberProfile();

  const [track, setTrack] = useState<Track>("ts");
  const [level, setLevel] = useState<Level>("junior");
  const [goal, setGoal] = useState("");
  const [contentReuse, setContentReuse] = useState(false);
  const [claudeScoring, setClaudeScoring] = useState(false);

  const [goalError, setGoalError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<{ tone: "ok" | "danger"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    if (profile.track === "ts" || profile.track === "dotnet") {
      setTrack(profile.track);
    }
    if (profile.level === "junior" || profile.level === "mid") {
      setLevel(profile.level);
    }
    setGoal(profile.goal ?? "");
    const reuseConsent = profile.consents.find((c) => c.purpose === "contentReuse");
    const claudeConsent = profile.consents.find((c) => c.purpose === "claudeScoring");
    setContentReuse(reuseConsent?.granted ?? false);
    setClaudeScoring(claudeConsent?.granted ?? false);
  }, [profile]);

  if (loading) {
    return (
      <>
        <AppShell mode="member" />
        <main id="main-content" className="container-narrow">
          <div className="card">
            <div className="skel" style={{ width: "45%" }} />
            <div className="skel" style={{ width: "80%" }} />
            <div className="skel" style={{ width: "65%" }} />
          </div>
        </main>
      </>
    );
  }

  if (error || !profile) {
    return <AuthRequiredState error={error} onRetry={reload} />;
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setGoalError(null);
    setSaveMessage(null);

    const trimmedGoal = goal.trim();
    if (!trimmedGoal || trimmedGoal.length > 240) {
      setGoalError("Enter a concise learning goal between 1 and 240 characters.");
      return;
    }

    setSaving(true);
    try {
      await api.updatePreferences({ track, level, goal: trimmedGoal });
      await api.recordConsent({ purpose: "contentReuse", policyVersion: "v1", granted: contentReuse });
      const updated = await api.recordConsent({
        purpose: "claudeScoring",
        policyVersion: "v1",
        granted: claudeScoring,
      });
      setProfile(updated);
      setSaveMessage({
        tone: "ok",
        text: `Preferences and v1 consent choices saved. Profile status is now "${updated.status}".`,
      });
    } catch (err) {
      setSaveMessage({
        tone: "danger",
        text: err instanceof Error ? err.message : "Could not save onboarding settings.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container-narrow">
        <div className="page-header">
          <div>
            <h1>Track Preferences &amp; Consent</h1>
            <p className="muted" style={{ margin: "6px 0 0" }}>
              Select your active track, target level, and explicit opt-in/opt-out consent decisions.
            </p>
          </div>
          <StatusPill tone={profile.status === "active" ? "ok" : "lavender"}>
            status: {profile.status}
          </StatusPill>
        </div>

        <Banner tone="lavender" title="AI scoring remains disabled in MVP">
          Even if you grant optional consent for future research,{" "}
          <code className="mono">aiScoringEnabled: {String(profile.aiScoringEnabled)}</code>. All scores come from
          deterministic matching and human reviewers. Recording false for both consent checkboxes still activates your
          profile.
        </Banner>

        {saveMessage ? <Banner tone={saveMessage.tone}>{saveMessage.text}</Banner> : null}

        <form onSubmit={handleSave} className="card" noValidate>
          <fieldset style={{ border: 0, padding: 0, margin: "0 0 18px" }}>
            <legend className="field-label" style={{ marginBottom: 10 }}>
              1. Active Track
            </legend>
            <div className="grid-2">
              <label
                htmlFor="track-ts"
                className="card-subtle"
                style={{
                  cursor: "pointer",
                  borderColor: track === "ts" ? "var(--bw-electric-text)" : undefined,
                  background: track === "ts" ? "var(--bw-electric-tint)" : undefined,
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                }}
              >
                <input
                  id="track-ts"
                  type="radio"
                  name="track"
                  value="ts"
                  checked={track === "ts"}
                  onChange={() => setTrack("ts")}
                  style={{ marginTop: 3 }}
                />
                <span>
                  <strong style={{ display: "block" }}>TypeScript / Node</strong>
                  <span className="small muted">Cleared Daily Diffs &amp; fresh A/B placements</span>
                </span>
              </label>

              <label
                htmlFor="track-dotnet"
                className="card-subtle"
                style={{
                  cursor: "pointer",
                  borderColor: track === "dotnet" ? "var(--bw-electric-text)" : undefined,
                  background: track === "dotnet" ? "var(--bw-electric-tint)" : undefined,
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                }}
              >
                <input
                  id="track-dotnet"
                  type="radio"
                  name="track"
                  value="dotnet"
                  checked={track === "dotnet"}
                  onChange={() => setTrack("dotnet")}
                  style={{ marginTop: 3 }}
                />
                <span>
                  <strong style={{ display: "block" }}>C# / .NET</strong>
                  <span className="small muted">Cleared Daily Diffs &amp; fresh A/B placements</span>
                </span>
              </label>
            </div>
          </fieldset>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="pref-level">2. Target Level</label>
              <select
                id="pref-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as Level)}
              >
                <option value="junior">Junior Engineer</option>
                <option value="mid">Mid-Level Engineer</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="pref-goal">
                3. Practice Goal (1–240 chars) <span aria-hidden="true">*</span>
              </label>
              <input
                id="pref-goal"
                type="text"
                maxLength={240}
                placeholder="Catch boundary and concurrency defects in code reviews"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                aria-required="true"
                aria-invalid={!!goalError}
                aria-describedby={goalError ? "pref-goal-error" : undefined}
              />
              {goalError ? (
                <p id="pref-goal-error" className="field-error" role="alert">
                  {goalError}
                </p>
              ) : null}
            </div>
          </div>

          <div style={{ marginTop: 12, marginBottom: 20 }}>
            <div className="field-label" style={{ marginBottom: 8 }}>
              4. Append-only Consent Decisions (<code className="mono">policyVersion: v1</code>)
            </div>

            <label
              htmlFor="consent-reuse"
              className="card-subtle"
              style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 10, cursor: "pointer" }}
            >
              <input
                id="consent-reuse"
                type="checkbox"
                checked={contentReuse}
                onChange={(e) => setContentReuse(e.target.checked)}
                style={{ width: 20, height: 20, marginTop: 2, flexShrink: 0 }}
              />
              <span>
                <strong style={{ display: "block" }}>contentReuse (optional)</strong>
                <span className="small muted">
                  Allow anonymized review patterns to inform future curriculum examples.
                </span>
              </span>
            </label>

            <label
              htmlFor="consent-claude"
              className="card-subtle"
              style={{ display: "flex", gap: 12, alignItems: "flex-start", cursor: "pointer" }}
            >
              <input
                id="consent-claude"
                type="checkbox"
                checked={claudeScoring}
                onChange={(e) => setClaudeScoring(e.target.checked)}
                style={{ width: 20, height: 20, marginTop: 2, flexShrink: 0 }}
              />
              <span>
                <strong style={{ display: "block" }}>claudeScoring (optional, gated off)</strong>
                <span className="small muted">
                  Record preference for future anonymized AI explanation evaluation once S2 gates pass.
                </span>
              </span>
            </label>
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Saving preferences..." : "Save Preferences & Consents"}
            </button>
            {profile.status === "active" ? (
              <>
                <Link href="/placement" className="btn-secondary">
                  Continue to Placement
                </Link>
                <Link href="/app" className="btn-secondary">
                  Go to Dashboard
                </Link>
              </>
            ) : null}
          </div>
        </form>
      </main>
    </>
  );
}
