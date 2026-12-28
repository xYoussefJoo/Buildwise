import React from "react";

export type BannerTone = "ok" | "lavender" | "warn" | "danger";

export function Banner({
  tone = "lavender",
  title,
  children,
  action,
}: {
  tone?: BannerTone;
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const isError = tone === "danger";
  return (
    <div
      className={`alert alert-${tone}`}
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        aria-hidden="true"
        style={{ flexShrink: 0, marginTop: 2 }}
      >
        {tone === "ok" ? (
          <path
            d="M3.5 9.5L7 13L14.5 5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <>
            <circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.6" />
            <path d="M9 5.5V9.5M9 12.2H9.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </>
        )}
      </svg>
      <div style={{ flex: 1, minWidth: 0 }}>
        {title ? <strong style={{ display: "block", marginBottom: 2 }}>{title}</strong> : null}
        <div>{children}</div>
      </div>
      {action ? <div style={{ flexShrink: 0 }}>{action}</div> : null}
    </div>
  );
}
