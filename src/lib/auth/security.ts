import "server-only";
import { createHash, createHmac } from "node:crypto";
import { getDatabase } from "@/lib/database";

export const sessionLifetime = 8 * 60 * 60;

export function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
function rateKey(value: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("Authentication is not configured.");
  return createHmac("sha256", secret).update(value).digest("hex");
}
async function consumeBucket(key: string): Promise<number> {
  const db = getDatabase();
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "AuthRateLimit" ("key", "count", "expiresAt")
    VALUES (${key}, 1, NOW() + INTERVAL '15 minutes')
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "AuthRateLimit"."expiresAt" <= NOW() THEN 1 ELSE "AuthRateLimit"."count" + 1 END,
      "expiresAt" = CASE WHEN "AuthRateLimit"."expiresAt" <= NOW() THEN NOW() + INTERVAL '15 minutes' ELSE "AuthRateLimit"."expiresAt" END
    RETURNING "count"
  `;
  return rows[0]?.count ?? Number.MAX_SAFE_INTEGER;
}

export async function allowLoginAttempt(email: string, request: Request) {
  const trusted = process.env.VERCEL === "1" || process.env.AUTH_TRUST_PROXY === "true";
  const source = trusted ? (request.headers.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 100) || "unknown") : "local";
  const [accountCount, sourceCount] = await Promise.all([
    consumeBucket(rateKey("account:" + email)),
    consumeBucket(rateKey("source:" + source)),
  ]);
  await getDatabase().authRateLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  return accountCount <= 8 && sourceCount <= 30;
}

export async function recordFailedLogin() {
  await getDatabase().auditLog.create({ data: { action: "LOGIN_FAILED", resource: "authentication" } });
}
