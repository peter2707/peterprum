import type { Metadata } from "next";

export function siteOrigin() {
  const configured = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : "");
  if (!configured) return process.env.NODE_ENV === "development" ? "http://localhost:3000" : undefined;
  try {
    const url = new URL(configured);
    if (url.username || url.password || url.search || url.hash || url.pathname !== "/") return undefined;
    if (url.protocol !== "https:" && !(process.env.NODE_ENV !== "production" && url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) return undefined;
    return url.origin;
  } catch { return undefined; }
}

export function pageMetadata(title: string, description: string, path: string): Metadata {
  const origin = siteOrigin();
  const url = origin ? new URL(path, origin).toString() : undefined;
  const noindex = process.env.VERCEL_ENV === "preview" || !origin;
  return { title, description, ...(url ? { alternates: { canonical: url } } : {}),
    robots: { index: !noindex, follow: !noindex },
    openGraph: { title, description, type: "website", ...(url ? { url } : {}) } };
}

export function structuredJson(value: unknown) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}