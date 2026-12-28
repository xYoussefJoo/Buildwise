"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useState } from "react";
import { api } from "@/lib/api";
import type { MemberProfileDto } from "@/lib/types";
import { BrandMark } from "./BrandMark";

export function isStaffRole(role?: string | null): boolean {
  return role === "reviewer" || role === "admin" || role === "founder";
}

export function AppShell({
  mode = "member",
  profile,
}: {
  mode?: "public" | "member";
  profile?: MemberProfileDto | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const navItems =
    mode === "public"
      ? [
          { href: "/", label: "Overview" },
          { href: "/curriculum", label: "Curriculum" },
          { href: "/sign-in", label: "Sign In" },
        ]
      : [
          { href: "/app", label: "Dashboard" },
          { href: "/app/roadmap", label: "Roadmap" },
          { href: "/app/exercises", label: "Exercises" },
          { href: "/placement", label: "Placement" },
          { href: "/app/mistakes", label: "Mistakes" },
          { href: "/app/progress", label: "Progress" },
          ...(isStaffRole(profile?.role) ? [{ href: "/admin", label: "Admin / Review" }] : []),
        ];

  async function handleLogout() {
    setSigningOut(true);
    try {
      await api.logout();
    } catch {
      // Clear navigation even if session was already expired
    } finally {
      setSigningOut(false);
      router.push("/sign-in");
    }
  }

  return (
    <header className="app-header">
      <div className="nav-left">
        <Link className="brand" href={mode === "public" ? "/" : "/app"} aria-label="Buildwise home">
          <BrandMark />
          <span className="brand-name">BUILDWISE</span>
        </Link>
        <nav className="main-nav" aria-label={mode === "public" ? "Public navigation" : "Workspace navigation"}>
          {navItems.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/app"
                  ? pathname === "/app"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className="nav-link"
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="header-right">
        {mode === "public" ? (
          <Link href="/sign-in" className="btn-header">
            Invite Sign-In
          </Link>
        ) : (
          <>
            {profile ? (
              <>
                {isStaffRole(profile.role) ? (
                  <span className="role-chip">role: {profile.role}</span>
                ) : null}
                <span className="member-chip">
                  {profile.track ?? "unset"} / {profile.level ?? "unset"} · {profile.status}
                </span>
              </>
            ) : (
              <span className="member-chip">Local Pilot</span>
            )}
            <Link href="/onboarding" className="btn-header">
              Profile
            </Link>
            <button
              type="button"
              className="btn-header"
              onClick={handleLogout}
              disabled={signingOut}
            >
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </>
        )}
      </div>
    </header>
  );
}
