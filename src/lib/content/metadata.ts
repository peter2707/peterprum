import { pageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getDatabase } from "@/lib/database";
import { defaultSettings } from "@/lib/cms/resources";
import { readSiteSettings } from "@/lib/cms/validation";

export async function portfolioMetadata(): Promise<Metadata> {
  await connection();
  let settings = defaultSettings;
  if (process.env.DATABASE_URL) {
    try {
      const row = await getDatabase().siteSettings.findUnique({ where: { key: "site" } });
      settings = readSiteSettings(row?.values);
    } catch { /* Keep safe default metadata during a database outage. */ }
  }
  return pageMetadata(settings.seoTitle || settings.name, settings.seoDescription, "/");
}