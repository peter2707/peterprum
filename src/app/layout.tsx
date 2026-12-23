import { AppearanceSync } from "@/components/desktop/appearance-app";
import { ThemeSync } from "@/components/theme-sync";
import { siteOrigin } from "@/lib/seo";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  ...(siteOrigin() ? { metadataBase: new URL(siteOrigin()!) } : {}),
  title: "Peter Prum | peterprum",
  authors: [{ name: "Peter Prum" }],
  description: "An interactive portfolio desktop built with Next.js.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `try { var t = localStorage.getItem("peterprum-theme") || localStorage.getItem("peter-port-theme"); if (t === "light" || t === "dark") document.documentElement.dataset.theme = t; } catch (e) {}` }} /></head>
      <body><ThemeSync /><AppearanceSync /><a className="skip-link" href="#main-content">Skip to content</a>{children}</body>
    </html>
  );
}