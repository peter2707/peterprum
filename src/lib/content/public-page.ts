import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { getPublicContent } from "./public-content";
import { emptyContent, type PublicContent } from "@/content/public";
import * as development from "@/content/development";
import { defaultSettings } from "@/lib/cms/resources";

export function developmentContent(): PublicContent {
  return { ...development, settings: defaultSettings,
    profile: { ...development.profile, resume: "/documents/peter-prum-resume.pdf" },
    articles: development.articles.filter(a => a.state === "published").map(a => ({ slug: a.slug, title: a.title, category: a.category,
      tags: a.tags, state: "published", body: a.paragraphs.join("\n\n") + (a.code ? "\n\n```ts\n" + a.code + "\n```" : "") })) };
}

export const publicPageContent = cache(async () => {
  await connection();
  if (process.env.DATABASE_URL) return getPublicContent();
  return process.env.NODE_ENV === "development" ? developmentContent() : emptyContent;
});