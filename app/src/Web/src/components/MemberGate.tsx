"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { MemberProfileDto } from "@/lib/types";
import { AppShell } from "./AppShell";
import { Banner } from "./Banner";

export function useMemberProfile() {
  const [profile, setProfile] = useState<MemberProfileDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | Error | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const me = await api.me();
      setProfile(me);
    } catch (err) {
      setProfile(null);
      setError(err instanceof Error ? err : new Error("Failed to load profile"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { profile, setProfile, loading, error, reload };
}

export function AuthRequiredState({
  error,
  onRetry,
}: {
  error: ApiError | Error | null;
  onRetry?: () => void;
}) {
  const isUnauth = error instanceof ApiError && error.status === 401;
  return (
    <>
      <AppShell mode="public" />
      <main id="main-content" className="container-narrow">
        <div className="card">
          <h1 style={{ marginBottom: 8 }}>{isUnauth ? "Sign in required" : "Unable to load session"}</h1>
          <p className="muted" style={{ marginTop: 0, marginBottom: 16 }}>
            {isUnauth
              ? "Your local Buildwise session is missing or expired. Paste a single-use test link token on the sign-in page to continue."
              : error?.message || "The Buildwise API could not be reached."}
          </p>
          <Banner tone={isUnauth ? "lavender" : "danger"}>
            {isUnauth
              ? "Sessions use same-origin HttpOnly cookies (/api/v1) and are never saved in browser storage."
              : error?.message || "Upstream API unavailable."}
          </Banner>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/sign-in" className="btn-primary">
              Go to Sign In
            </Link>
            {onRetry ? (
              <button type="button" className="btn-secondary" onClick={onRetry}>
                Retry
              </button>
            ) : null}
          </div>
        </div>
      </main>
    </>
  );
}
