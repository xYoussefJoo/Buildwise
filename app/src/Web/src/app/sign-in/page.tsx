"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import { AppShell, isStaffRole } from "@/components/AppShell";
import { Banner } from "@/components/Banner";
import { StatusPill } from "@/components/StatusPill";
import { api, ApiError } from "@/lib/api";

export default function SignInPage() {
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [addressError, setAddressError] = useState<string | null>(null);
  const [linkStatus, setLinkStatus] = useState<{
    tone: "ok" | "lavender" | "danger";
    message: string;
  } | null>(null);
  const [requesting, setRequesting] = useState(false);

  const [token, setToken] = useState("");
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [consumeError, setConsumeError] = useState<string | null>(null);
  const [consuming, setConsuming] = useState(false);

  async function handleRequestLink(e: React.FormEvent) {
    e.preventDefault();
    setAddressError(null);
    setLinkStatus(null);
    const trimmed = address.trim();
    if (!trimmed || !trimmed.includes("@")) {
      setAddressError("Enter a valid invited email address.");
      return;
    }

    setRequesting(true);
    try {
      const res = await api.requestLink(trimmed);
      if (res.retryAfterSeconds && res.retryAfterSeconds > 0) {
        setLinkStatus({
          tone: "lavender",
          message: `Request recorded. Rate limit cooldown active: retry in ${res.retryAfterSeconds}s. For local testing, check the configured BUILDWISE_TEST_LINK_SINK file.`,
        });
      } else {
        setLinkStatus({
          tone: "ok",
          message:
            "If that address is on the local invite list, a single-use token was written to the test link sink. Paste the token on the right to sign in.",
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to request sign-in link.";
      setLinkStatus({ tone: "danger", message });
    } finally {
      setRequesting(false);
    }
  }

  async function handleConsumeToken(e: React.FormEvent) {
    e.preventDefault();
    setTokenError(null);
    setConsumeError(null);
    const trimmed = token.trim();
    if (!trimmed) {
      setTokenError("Paste the single-use test link token.");
      return;
    }

    setConsuming(true);
    try {
      await api.consumeLink(trimmed);
      setToken("");
      const profile = await api.me();
      if (isStaffRole(profile.role)) {
        router.push("/admin");
      } else if (profile.status === "onboarding") {
        router.push("/onboarding");
      } else {
        router.push("/app");
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setConsumeError(err.detail);
      } else if (err instanceof Error) {
        setConsumeError(err.message);
      } else {
        setConsumeError("Unable to consume sign-in token.");
      }
    } finally {
      setConsuming(false);
    }
  }

  return (
    <>
      <AppShell mode="public" />
      <main id="main-content" className="container">
        <div className="page-header">
          <div>
            <h1>Invite &amp; Local Token Sign-In</h1>
            <p className="muted" style={{ margin: "6px 0 0" }}>
              Same-origin <code className="mono">/api/v1</code> cookie authentication. No credentials are stored in
              browser storage.
            </p>
          </div>
          <StatusPill tone="lavender">HttpOnly bw_session</StatusPill>
        </div>

        <div className="grid-2" style={{ alignItems: "start" }}>
          <section className="card" aria-labelledby="request-heading">
            <h2 id="request-heading" style={{ marginBottom: 6 }}>
              1. Request single-use invite link
            </h2>
            <p className="muted small" style={{ marginTop: 0, marginBottom: 16 }}>
              Local pilot eligibility is controlled by <code className="mono">BUILDWISE_TEST_INVITES</code>. Up to 3
              requests per address per 15 minutes.
            </p>

            {linkStatus ? (
              <Banner tone={linkStatus.tone}>{linkStatus.message}</Banner>
            ) : null}

            <form onSubmit={handleRequestLink} noValidate>
              <div className="field">
                <label htmlFor="invite-address">
                  Invited address <span aria-hidden="true">*</span>
                </label>
                <input
                  id="invite-address"
                  type="email"
                  autoComplete="email"
                  placeholder="learner@example.test"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  aria-required="true"
                  aria-invalid={!!addressError}
                  aria-describedby={addressError ? "invite-address-error" : undefined}
                />
                {addressError ? (
                  <p id="invite-address-error" className="field-error" role="alert">
                    {addressError}
                  </p>
                ) : null}
              </div>

              <button type="submit" className="btn-secondary" disabled={requesting}>
                {requesting ? "Requesting link..." : "Request test link"}
              </button>
            </form>
          </section>

          <section className="card" aria-labelledby="consume-heading">
            <h2 id="consume-heading" style={{ marginBottom: 6 }}>
              2. Paste test token to sign in
            </h2>
            <p className="muted small" style={{ marginTop: 0, marginBottom: 16 }}>
              Paste the single-use token from <code className="mono">BUILDWISE_TEST_LINK_SINK</code> (or a test token
              issued for a member, reviewer, or admin account).
            </p>

            {consumeError ? (
              <Banner tone="danger" title="Sign-in rejected">
                {consumeError}
              </Banner>
            ) : null}

            <form onSubmit={handleConsumeToken} noValidate>
              <div className="field">
                <label htmlFor="magic-token">
                  Single-use link token <span aria-hidden="true">*</span>
                </label>
                <input
                  id="magic-token"
                  type="text"
                  className="mono"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Paste token from test link sink"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  aria-required="true"
                  aria-invalid={!!tokenError}
                  aria-describedby={tokenError ? "magic-token-error" : undefined}
                />
                {tokenError ? (
                  <p id="magic-token-error" className="field-error" role="alert">
                    {tokenError}
                  </p>
                ) : null}
              </div>

              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                <button type="submit" className="btn-primary" disabled={consuming}>
                  {consuming ? "Verifying token..." : "Sign in with token"}
                </button>
                <Link href="/app" className="btn-secondary">
                  Already signed in? Open Dashboard
                </Link>
              </div>
            </form>
          </section>
        </div>
      </main>
    </>
  );
}
