import { connection } from "next/server";
import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/seo";
import { publicPageContent } from "@/lib/content/public-page";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const origin = siteOrigin();
  if (!origin || process.env.VERCEL_ENV === "preview") return [];
  const content = await publicPageContent();
  const paths = ["/", "/about", "/projects", "/articles", "/education", "/experience",
    ...(content.settings.contactEnabled ? ["/contact"] : []),
    ...content.projects.map(p => "/projects/" + p.slug), ...content.articles.map(a => "/articles/" + a.slug)];
  return paths.map(path => ({ url: origin + path }));
}