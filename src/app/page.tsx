import { StructuredData } from "@/components/public/site";
import { siteOrigin } from "@/lib/seo";
import { Suspense } from "react";
import { portfolioMetadata } from "@/lib/content/metadata";
export const generateMetadata = portfolioMetadata;
import { connection } from "next/server";
import { Desktop } from "@/components/desktop/desktop";
import { PublicContentProvider } from "@/components/virtual/content-context";
import { emptyContent, type PublicContent } from "@/content/public";
import { getPublicContent } from "@/lib/content/public-content";
import * as development from "@/content/development";
import { defaultSettings } from "@/lib/cms/resources";

function developmentContent(): PublicContent {
  return {
    ...development,
    settings: defaultSettings,
    profile: { ...development.profile, resume: "/documents/peter-prum-resume.pdf" },
    articles: development.articles.filter((article) => article.state === "published")
      .map((article) => ({ ...article, state: "published" })),
  };
}

async function DesktopWorkspace() {
  await connection();
  let content: PublicContent;
  let notice = "";
  if (!process.env.DATABASE_URL) {
    const local = process.env.NODE_ENV === "development";
    content = local ? developmentContent() : emptyContent;
    notice = local ? "Development content · Database not configured" : "Portfolio content is temporarily unavailable.";
  } else {
    try {
      content = await getPublicContent();
    } catch {
      content = emptyContent;
      notice = "Portfolio content is temporarily unavailable.";
    }
  }
  return <>
    {siteOrigin() && <StructuredData value={{ "@context": "https://schema.org", "@type": "WebSite", name: content.settings.name, url: siteOrigin() }} />}
    <PublicContentProvider content={content}><Desktop /></PublicContentProvider>
    {notice && <p className="content-notice" role="status">{notice}</p>}
  </>;
}

export default function Home() {
  return <Suspense fallback={<main className="desktop" aria-label="Loading portfolio workspace" />}>
    <DesktopWorkspace />
  </Suspense>;
}