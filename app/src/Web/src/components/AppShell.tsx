"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { MemberProfileDto } from "@/lib/types";
import { BrandMark, Glyph } from "./BrandMark";

export function isStaffRole(role?: string | null): boolean {
  return role === "reviewer" || role === "admin" || role === "founder";
}

export function useThemePreference() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    let value = document.documentElement.dataset.theme === "dark";
    try {
      value = localStorage.getItem("bw-theme") === "dark";
    } catch {
      // Storage may be unavailable in restricted contexts.
    }
    document.documentElement.dataset.theme = value ? "dark" : "light";
    setDark(value);
  }, []);

  function toggleTheme() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    try {
      localStorage.setItem("bw-theme", theme);
    } catch {
      // Ignore storage errors for non-sensitive theme state.
    }
  }

  return { dark, toggleTheme };
}

export function AppShell({ mode = "member", profile }: { mode?: "public" | "member"; profile?: MemberProfileDto | null }) {
  const { dark, toggleTheme } = useThemePreference();
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && menuOpen) {
        setMenuOpen(false);
        triggerRef.current?.focus();
      }
    }
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && event.target instanceof Node && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("keydown", handleEscape);
    document.addEventListener("click", handleOutsideClick);
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.removeEventListener("click", handleOutsideClick);
    };
  }, [menuOpen]);

  const navItems = mode === "public"
    ? [{ href: "/curriculum", label: "Courses" }]
    : [
        { href: "/app", label: "Home" },
        { href: "/app/roadmap", label: "Explore" },
        { href: "/app/exercises", label: "Practice" },
        { href: "/app/progress", label: "Progress" },
      ];

  async function handleLogout() {
    setSigningOut(true);
    try {
      await api.logout();
    } catch {
      // Expired sessions still return to the public sign-in screen.
    } finally {
      setSigningOut(false);
      router.replace("/sign-in");
      router.refresh();
    }
  }

  return (
    <header className={mode === "member" ? "app-header member" : "app-header guest"}>
      <div className="nav-left">
        <Link className="brand" href={mode === "public" ? "/" : "/app"} aria-label="Buildwise home">
          <BrandMark />
          <span className="brand-name">Buildwise</span>
        </Link>
        <nav className="main-nav" aria-label={mode === "public" ? "Public navigation" : "Learning navigation"}>
          {navItems.map((item) => {
            const active = pathname === item.href ||
              (item.label === "Explore" && /^\/app\/(roadmap|modules|path)(\/|$)/.test(pathname)) ||
              (item.label === "Practice" && /^\/app\/(reviews|attempts|exercises)(\/|$)/.test(pathname)) ||
              (item.label === "Progress" && (pathname === "/app/mistakes" || pathname.startsWith("/placement")));
            return (
              <Link
                key={item.href}
                href={item.href}
                className="nav-link"
                aria-current={active ? "page" : undefined}
              >
                {mode === "member" ? <Glyph name={item.label} /> : null}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="header-right">
        <button
          type="button"
          className="theme-toggle"
          aria-label="Dark mode"
          aria-pressed={dark}
          onClick={toggleTheme}
        >
          <Glyph name={dark ? "sun" : "moon"} />
        </button>
        {mode === "public" ? (
          pathname === "/sign-up" ? (
            <Link href="/sign-in" className="btn-header">Sign in</Link>
          ) : (
            <Link href="/sign-up" className="btn-header">Create account</Link>
          )
        ) : (
          <div ref={menuRef} className="profile-menu">
            <button
              ref={triggerRef}
              type="button"
              className="profile-menu__trigger"
              aria-label="Profile"
              aria-expanded={menuOpen}
              aria-controls="profile-menu-panel"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Glyph name="user" />
              <Glyph name="down" />
            </button>
            <div id="profile-menu-panel" className="profile-menu__panel" hidden={!menuOpen}>
              <Link href="/onboarding" onClick={() => setMenuOpen(false)}>Learning preferences</Link>
              <Link href="/placement" onClick={() => setMenuOpen(false)}>Optional skill check</Link>
              <Link href="/app/mistakes" onClick={() => setMenuOpen(false)}>Mistake map</Link>
              {isStaffRole(profile?.role) ? (
                <Link href="/admin" onClick={() => setMenuOpen(false)}>Staff tools</Link>
              ) : null}
              <button type="button" onClick={handleLogout} disabled={signingOut}>
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
