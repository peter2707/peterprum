import "server-only";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { getDatabase } from "@/lib/database";
import { readSiteSettings } from "@/lib/cms/validation";
import { safeReferrer, validSubject } from "./events";
import { eventSchema } from "./schema";

export async function analyticsEnabled() {
  if (!process.env.DATABASE_URL) return false;
  try {
    const settings = await getDatabase().siteSettings.findUnique({ where: { key: "site" } });
    return readSiteSettings(settings?.values).analyticsEnabled;
  } catch { return false; }
}

export async function collectEvent(input: unknown, headers: Headers, token?: string) {
  const parsed = eventSchema.safeParse(input);
  if (!parsed.success || !validSubject(parsed.data.kind, parsed.data.subject)) return { status: 400 };
  if (headers.get("dnt") === "1" || headers.get("sec-gpc") === "1" || !await analyticsEnabled()) return { status: 204 };
  const db = getDatabase();
  const event = parsed.data;
  if (event.kind === "PROJECT_VIEW" && !await db.project.findFirst({ where: { slug: event.subject, status: "PUBLISHED" }, select: { id: true } })) return { status: 400 };
  if (event.kind === "ARTICLE_VIEW" && !await db.article.findFirst({ where: { slug: event.subject, status: "PUBLISHED",
    OR: [{ publishedAt: null }, { publishedAt: { lte: new Date() } }] }, select: { id: true } })) return { status: 400 };
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) return { status: 503 };
  const trusted = process.env.VERCEL === "1" || process.env.AUTH_TRUST_PROXY === "true";
  const source = trusted ? headers.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 100) || "unknown" : "local";
  const key = createHmac("sha256", secret).update("analytics:" + source).digest("hex");
  const counts = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "AuthRateLimit" ("key", "count", "expiresAt") VALUES (${key}, 1, NOW() + INTERVAL '1 minute')
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "AuthRateLimit"."expiresAt" <= NOW() THEN 1 ELSE "AuthRateLimit"."count" + 1 END,
      "expiresAt" = CASE WHEN "AuthRateLimit"."expiresAt" <= NOW() THEN NOW() + INTERVAL '1 minute' ELSE "AuthRateLimit"."expiresAt" END
    RETURNING "count"`;
  if ((counts[0]?.count ?? 121) > 120) return { status: 429 };
  const hash = (value: string) => createHash("sha256").update(value).digest("hex");
  let session = token && /^[A-Za-z0-9_-]{43}$/.test(token)
    ? await db.visitorSession.findFirst({ where: { tokenHash: hash(token), expiresAt: { gt: new Date() } }, select: { id: true } }) : null;
  let newToken: string | undefined;
  if (!session) {
    newToken = randomBytes(32).toString("base64url");
    session = await db.visitorSession.create({ data: { tokenHash: hash(newToken), device: event.device,
      expiresAt: new Date(Date.now() + 86400000) }, select: { id: true } });
  }
  await db.analyticsEvent.create({ data: { kind: event.kind, subject: event.subject, device: event.device,
    referrerHost: safeReferrer(event.referrerHost), visitorSessionId: session.id } });
  if (Math.random() < .01) {
    const cutoff = new Date(Date.now() - 90 * 86400000);
    await db.analyticsEvent.deleteMany({ where: { createdAt: { lt: cutoff } } });
    await db.visitorSession.deleteMany({ where: { createdAt: { lt: cutoff } } });
    await db.authRateLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  }
  return { status: 204, token: newToken };
}