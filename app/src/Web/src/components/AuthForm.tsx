"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { isStaffRole, useThemePreference } from "@/components/AppShell";
import { BrandMark, Glyph } from "@/components/BrandMark";
import { safeCourseReturnTo } from "@/lib/auth-navigation";
import { api, ApiError } from "@/lib/api";
import type { MemberProfileDto } from "@/lib/types";

export type AuthMode = "sign-in" | "sign-up";

function getDestination(): string {
  if (typeof window === "undefined") return "/app/roadmap";
  return safeCourseReturnTo(new URLSearchParams(window.location.search).get("returnTo")) ?? "/app/roadmap";
}

function authMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "Buildwise is temporarily unavailable. Try again in a moment.";
  switch (error.code) {
    case "invalid_credentials": return "Email or password is incorrect.";
    case "account_unavailable": return "An account could not be created with this email. Try signing in or use another email.";
    case "invalid_request":
      return error.status === 400
        ? "Check your email and password. New passwords need at least 12 characters."
        : "Check your information and try again.";
    case "rate_limited": return "Too many attempts. Wait a little and try again.";
    default: return "We couldn't complete that request. Try again in a moment.";
  }
}

function destinationFor(profile: MemberProfileDto, requested: string): string {
  return isStaffRole(profile.role) ? "/admin" : requested;
}

export function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const { dark, toggleTheme } = useThemePreference();
  const creating = mode === "sign-up";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [returnTo, setReturnTo] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const requested = getDestination();
    setReturnTo(safeCourseReturnTo(new URLSearchParams(window.location.search).get("returnTo")));
    void api.me().then((profile) => {
      if (active) router.replace(destinationFor(profile, requested));
    }).catch((error: unknown) => {
      if (!active) return;
      if (error instanceof ApiError && error.status === 401) {
        setCheckingSession(false);
        return;
      }
      setMessage("Buildwise is temporarily unavailable. Try again in a moment.");
      setCheckingSession(false);
    });
    return () => { active = false; };
  }, [router]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setMessage(null);
    setPending(true);
    try {
      const input = { email: email.trim(), password };
      const profile = creating ? await api.signUp(input) : await api.login(input);
      setPassword("");
      router.replace(destinationFor(profile, getDestination()));
      router.refresh();
    } catch (error) {
      setMessage(authMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <main id="main-content" className="auth-page">
      <div className="auth-topbar">
        <Link href="/curriculum" className="text">Browse courses</Link>
        <button
          type="button"
          className="theme-toggle"
          aria-label="Dark mode"
          aria-pressed={dark}
          onClick={toggleTheme}
        >
          <Glyph name={dark ? "sun" : "moon"} />
        </button>
      </div>

      <Link href="/" className="brand auth-brand" aria-label="Buildwise home">
        <BrandMark />
        <span className="brand-name">Buildwise</span>
      </Link>

      <section className="auth-card" aria-labelledby="auth-title">
        <h1 id="auth-title">{creating ? "Create account" : "Sign in"}</h1>
        <p className="muted auth-intro">
          {creating
            ? "Create an account to choose a course and save your progress."
            : "Sign in to continue your learning."}
        </p>

        {message ? <p className="auth-message" role="alert">{message}</p> : null}
        {checkingSession ? (
          <div className="auth-loading" role="status" aria-live="polite">Checking your sign-in…</div>
        ) : (
          <form onSubmit={submit} className="auth-form">
            <div className="field">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <div className="password-control">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={creating ? "new-password" : "current-password"}
                  required
                  minLength={creating ? 12 : undefined}
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-describedby={creating ? "auth-password-help" : undefined}
                />
                <button
                  className="password-toggle"
                  type="button"
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? "Hide" : "Show"}<span className="sr-only"> password</span>
                </button>
              </div>
              {creating ? (
                <p id="auth-password-help" className="field-help">
                  Use at least 12 characters. Passwords are case-sensitive.
                </p>
              ) : null}
            </div>

            <button className="btn-primary auth-submit" type="submit" disabled={pending}>
              {pending ? "Please wait…" : creating ? "Create account" : "Sign in"}
            </button>
          </form>
        )}

        <p className="auth-switch">
          {creating ? "Already a member? " : "New to Buildwise? "}
          <Link
            href={
              returnTo
                ? `${creating ? "/sign-in" : "/sign-up"}?returnTo=${encodeURIComponent(returnTo)}`
                : creating
                  ? "/sign-in"
                  : "/sign-up"
            }
          >
            {creating ? "Sign in" : "Create account"}
          </Link>
        </p>
        <p className="auth-note">Email verification and password recovery aren’t available in this local build.</p>
      </section>
    </main>
  );
}
