import "server-only";
import { createHmac } from "node:crypto";
import { z } from "zod";
import { getDatabase } from "@/lib/database";
import { readSiteSettings } from "@/lib/cms/validation";

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(254),
  message: z.string().trim().min(10).max(3000),
  website: z.string().max(200).optional(),
});

export async function submitContact(input: unknown, headers: Headers) {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return { status: 400, message: "Check your name, email and message." };
  if (parsed.data.website) return { status: 200, message: "Message received." };
  const db = getDatabase();
  const settings = await db.siteSettings.findUnique({ where: { key: "site" } });
  if (!readSiteSettings(settings?.values).contactEnabled) return { status: 403, message: "Contact is unavailable." };
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("Contact protection is not configured.");
  const trusted = process.env.VERCEL === "1" || process.env.AUTH_TRUST_PROXY === "true";
  const source = trusted ? headers.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 100) || "unknown" : "local";
  const key = createHmac("sha256", secret).update("contact:" + source).digest("hex");
  await db.authRateLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const rows = await db.$queryRaw<{ count: number }[]> `
    INSERT INTO "AuthRateLimit" ("key", "count", "expiresAt")
    VALUES (${key}, 1, NOW() + INTERVAL '15 minutes')
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "AuthRateLimit"."expiresAt" <= NOW() THEN 1 ELSE "AuthRateLimit"."count" + 1 END,
      "expiresAt" = CASE WHEN "AuthRateLimit"."expiresAt" <= NOW() THEN NOW() + INTERVAL '15 minutes' ELSE "AuthRateLimit"."expiresAt" END
    RETURNING "count"`;
  if ((rows[0]?.count ?? 100) > 5) return { status: 429, message: "Too many submissions. Please try again later." };
  await db.$transaction(async tx => {
    await tx.contactMessage.create({ data: { name: parsed.data.name, email: parsed.data.email, message: parsed.data.message } });
    if (readSiteSettings(settings?.values).analyticsEnabled && headers.get("dnt") !== "1" && headers.get("sec-gpc") !== "1")
      await tx.analyticsEvent.create({ data: { kind: "CONTACT_SUBMISSION" } });
  });
  return { status: 200, message: "Message received." };
}