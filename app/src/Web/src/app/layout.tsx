import type { Metadata } from "next";
import "./globals.css";
import "./academy.css";

export const metadata: Metadata = {
  title: "Buildwise — Developer Academy",
  description: "Choose a course, learn through real code reviews, and keep your progress.",
  icons: { icon: "/icon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
