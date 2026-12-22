import { connection } from "next/server";
import { getDatabase } from "@/lib/database";
import { recordMetric } from "@/lib/monitoring";

export async function GET() {
  await connection();
  const start = performance.now();
  let healthy = false;
  try {
    await getDatabase().$queryRaw`SELECT 1`;
    healthy = true;
  } catch { /* The public response contains no connection details. */ }
  await recordMetric({ kind: "HEALTH", route: "health", status: healthy ? 200 : 503, durationMs: Math.round(performance.now() - start) });
  return Response.json({ status: healthy ? "ok" : "unavailable" }, { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}