import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Peter Prum | peter-port",
  authors: [{ name: "Peter Prum" }],
  description: "An interactive portfolio desktop built with Next.js.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
