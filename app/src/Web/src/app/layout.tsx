import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Buildwise — Engineering Practice & Review Workbench",
  description:
    "Private invite-only engineering judgment practice: visual lessons, Daily Diff reviews, unseen placements, and human scoring.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
