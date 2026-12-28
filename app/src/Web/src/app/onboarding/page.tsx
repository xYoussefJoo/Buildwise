"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { Glyph } from "@/components/BrandMark";
import { AuthRequiredState, useMemberProfile } from "@/components/MemberGate";
import { api } from "@/lib/api";
import type { Level, Track } from "@/lib/types";

type ConsentPurpose = "contentReuse" | "claudeScoring";

export default function LearningPreferencesPage() {
  const { profile, setProfile, loading, error, reload } = useMemberProfile();
  const [track, setTrack] = useState<Track | "">("");
  const [level, setLevel] = useState<Level | "">("");
  const [goal, setGoal] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: "ok" | "danger"; text: string } | null>(null);

  useEffect(() => {
    if (!profile) return;
    setTrack(profile.track ?? "");
    setLevel(profile.level ?? "");
    setGoal(profile.goal ?? "");
  }, [profile]);

  if (loading) {
    return (
      <>
        <AppShell mode="member" />
        <main id="main-content" className="container-narrow">
          <div className="card" role="status" aria-busy="true">
            Loading preferences…
          </div>
        </main>
      </>
    );
  }

  if (error || !profile) {
    return <AuthRequiredState error={error} onRetry={reload} />;
  }

  async function savePreferences(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const input: { track?: Track; level?: Level; goal?: string } = {};
      if (track === "ts" || track === "dotnet") input.track = track;
      if (level === "junior" || level === "mid") input.level = level;
      if (goal.trim()) input.goal = goal.trim();
      if (Object.keys(input).length === 0) {
        setNotice({ tone: "danger", text: "Choose a preference or add a learning goal before saving." });
        return;
      }
      const updated = await api.updatePreferences(input);
      setProfile(updated);
      setNotice({ tone: "ok", text: "Your learning preferences are saved." });
    } catch {
      setNotice({ tone: "danger", text: "Your preferences couldn’t be saved. Try again in a moment." });
    } finally {
      setSaving(false);
    }
  }

  async function saveConsent(purpose: ConsentPurpose, granted: boolean) {
    setNotice(null);
    try {
      const updated = await api.recordConsent({ purpose, policyVersion: "v1", granted });
      setProfile(updated);
      setNotice({ tone: "ok", text: "Your research choice is saved." });
    } catch {
      setNotice({ tone: "danger", text: "Your choice couldn’t be saved. Try again in a moment." });
    }
  }

  const consentValue = (purpose: ConsentPurpose) =>
    profile.consents.find((consent) => consent.purpose === purpose)?.granted;

  return (
    <>
      <AppShell mode="member" profile={profile} />
      <main id="main-content" className="container-narrow">
        <div style={{ marginBottom: 16 }}>
          <Link href="/app/roadmap" className="text-link">
            <Glyph name="back" />
            <span>Explore courses</span>
          </Link>
        </div>

        <div className="page-header">
          <div>
            <h1>Learning preferences</h1>
            <p className="muted">These choices are optional. You can study without setting them.</p>
          </div>
        </div>

        {notice ? <Banner tone={notice.tone}>{notice.text}</Banner> : null}

        <section className="card" aria-labelledby="preference-heading">
          <h2 id="preference-heading" style={{ marginBottom: 6 }}>
            Course preferences
          </h2>
          <p className="muted" style={{ marginTop: 0, marginBottom: 16 }}>
            We use these choices to select a matching practice challenge.
          </p>
          <form onSubmit={savePreferences}>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="settings-track">Language</label>
                <select
                  id="settings-track"
                  value={track}
                  onChange={(event) => setTrack(event.target.value as Track | "")}
                >
                  <option value="">Not set</option>
                  <option value="ts">TypeScript</option>
                  <option value="dotnet">C#</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="settings-level">Experience level</label>
                <select
                  id="settings-level"
                  value={level}
                  onChange={(event) => setLevel(event.target.value as Level | "")}
                >
                  <option value="">Not set</option>
                  <option value="junior">Junior</option>
                  <option value="mid">Mid</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="settings-goal">Learning goal (optional)</label>
              <textarea
                id="settings-goal"
                maxLength={240}
                value={goal}
                onChange={(event) => setGoal(event.target.value)}
                placeholder="What would you like to improve?"
              />
            </div>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Saving…" : "Save preferences"}
            </button>
          </form>
        </section>

        <section className="card" aria-labelledby="research-heading" style={{ marginTop: 22 }}>
          <h2 id="research-heading" style={{ marginBottom: 6 }}>
            Optional research choices
          </h2>
          <p className="muted" style={{ marginTop: 0, marginBottom: 12 }}>
            These choices are separate from your account and courses. Not set means you haven’t chosen.
          </p>
          <div className="research-choice">
            <div>
              <h3>Reuse your practice responses</h3>
              <p className="small muted" style={{ margin: "4px 0" }}>
                Allow your practice responses to be considered when improving course material.
              </p>
              <p className="small" style={{ margin: 0 }} role="status">
                Choice:{" "}
                {consentValue("contentReuse") === undefined
                  ? "Not set"
                  : consentValue("contentReuse")
                    ? "Allowed"
                    : "Not allowed"}
              </p>
            </div>
            <div className="choice-actions">
              <button type="button" className="btn-secondary" onClick={() => void saveConsent("contentReuse", true)}>
                Allow
              </button>
              <button type="button" className="btn-secondary" onClick={() => void saveConsent("contentReuse", false)}>
                Don’t allow
              </button>
            </div>
          </div>
          <div className="research-choice">
            <div>
              <h3>AI-assisted research</h3>
              <p className="small muted" style={{ margin: "4px 0" }}>
                Allow AI-assisted explanations to be considered for research. AI does not decide your course results.
              </p>
              <p className="small" style={{ margin: 0 }} role="status">
                Choice:{" "}
                {consentValue("claudeScoring") === undefined
                  ? "Not set"
                  : consentValue("claudeScoring")
                    ? "Allowed"
                    : "Not allowed"}
              </p>
            </div>
            <div className="choice-actions">
              <button type="button" className="btn-secondary" onClick={() => void saveConsent("claudeScoring", true)}>
                Allow
              </button>
              <button type="button" className="btn-secondary" onClick={() => void saveConsent("claudeScoring", false)}>
                Don’t allow
              </button>
            </div>
          </div>
        </section>

        <section className="card" style={{ marginTop: 22, padding: 8 }}>
          <Link href="/placement" className="list-row">
            <span className="list-row__num">
              <Glyph name="goal" />
            </span>
            <span className="list-row__grow">
              Optional skill check
              <small>Separate from courses and not required to begin learning</small>
            </span>
            <Glyph name="next" />
          </Link>
        </section>
      </main>
    </>
  );
}
