"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { safeCourseReturnTo, signInPath } from "@/lib/auth-navigation";
import type { MemberProfileDto } from "@/lib/types";
import { AppShell } from "./AppShell";
import { Banner } from "./Banner";

export function useMemberProfile() {
  const router = useRouter();
  const pathname = usePathname();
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

  useEffect(() => {
    function recheckRestoredPage(event: PageTransitionEvent) {
      if (event.persisted) void reload();
    }
    window.addEventListener("pageshow", recheckRestoredPage);
    return () => window.removeEventListener("pageshow", recheckRestoredPage);
  }, [reload]);

  useEffect(() => {
    if (!(error instanceof ApiError) || error.status !== 401) return;
    const requested = safeCourseReturnTo(`${pathname}${window.location.search}`);
    router.replace(signInPath(requested));
  }, [error, pathname, router]);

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
            {isUnauth ? "Sign in to continue." : "We couldn't load your learning space. Try again in a moment."}
          </p>
          <Banner tone={isUnauth ? "lavender" : "danger"}>
            {isUnauth
              ? "Sign in to continue."
              : "Your saved work is still on your account. Try again in a moment."}
          </Banner>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <Link href="/sign-in" className="btn-primary">
              Sign in
            </Link>
            <Link href="/sign-up" className="btn-secondary">Create account</Link>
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
