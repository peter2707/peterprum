import { siteOrigin } from "@/lib/seo";

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    let url = new URL(request.url);
    const host = request.headers.get("host");
    if (host) url = new URL(url.protocol + "//" + host);
    const configured = process.env.SITE_URL ? siteOrigin() : undefined;
    if (configured && new URL(configured).host === url.host) return origin === configured;
    return origin === url.origin;
  } catch {
    return false;
  }
}