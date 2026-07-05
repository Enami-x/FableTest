import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "PyroSynergy",
  description: "Client onboarding-to-website pipeline.",
};

// Minimal root layout. Internal console chrome lives in (console)/layout.tsx;
// public client portal pages under /portal render on their own, chrome-free.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
