import React from "react";

export type PillTone = "ok" | "lavender" | "warn" | "danger" | "neutral";

function PillIcon({ tone }: { tone: PillTone }) {
  if (tone === "ok") {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <path
          d="M2.2 6.2L4.8 8.8L9.8 3.4"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (tone === "warn" || tone === "danger") {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <circle cx="6" cy="6" r="4.6" stroke="currentColor" strokeWidth="1.4" />
        <path d="M6 3.5V6.3M6 8.3H6.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (tone === "lavender") {
    return (
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
        <rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1.8" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="6" cy="6" r="1.4" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <circle cx="6" cy="6" r="3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function StatusPill({
  tone = "neutral",
  children,
  mono = false,
}: {
  tone?: PillTone;
  children: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <span className={`pill pill-${tone}${mono ? " mono" : ""}`}>
      <PillIcon tone={tone} />
      <span>{children}</span>
    </span>
  );
}
