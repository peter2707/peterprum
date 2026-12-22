import Link from "next/link";
import { structuredJson } from "@/lib/seo";

const links = [["Desktop", "/"], ["About", "/about"], ["Projects", "/projects"], ["Articles", "/articles"],
  ["Education", "/education"], ["Experience", "/experience"], ["Contact", "/contact"]] as const;

export function PublicNav() {
  return <nav className="public-nav" aria-label="Portfolio pages">{links.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}</nav>;
}
export function PublicPage({ children }: { children: React.ReactNode }) {
  return <main id="main-content" tabIndex={-1} className="reading-page public-page"><PublicNav />{children}</main>;
}
export function StructuredData({ value }: { value: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredJson(value) }} />;
}