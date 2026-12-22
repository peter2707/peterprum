import "server-only";
import { getDatabase } from "@/lib/database";

type Metric = { kind: "API" | "ERROR" | "HEALTH"; route: string; status?: number; durationMs?: number; code?: string };

export async function recordMetric(metric: Metric) {
  const safe = { ...metric, route: metric.route.slice(0, 80), code: metric.code?.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) };
  console.info(JSON.stringify({ event: "service_metric", ...safe }));
  if (!process.env.DATABASE_URL) return;
  try {
    const db = getDatabase();
    await db.serviceMetric.create({ data: safe });
    if (Math.random() < .01) {
      const cutoff = new Date(Date.now() - 30 * 86400000);
      await db.serviceMetric.deleteMany({ where: { createdAt: { lt: cutoff } } });
    }
  } catch { console.error(JSON.stringify({ event: "metric_storage_unavailable" })); }
}

export async function monitored(route: string, handler: () => Promise<Response>) {
  const start = performance.now();
  try {
    const response = await handler();
    await recordMetric({ kind: "API", route, status: response.status, durationMs: Math.round(performance.now() - start) });
    if (response.status >= 500) await recordMetric({ kind: "ERROR", route, code: "HTTP_" + response.status });
    return response;
  } catch (error) {
    await recordMetric({ kind: "API", route, status: 500, durationMs: Math.round(performance.now() - start) });
    await recordMetric({ kind: "ERROR", route, code: "API_EXCEPTION" });
    throw error;
  }
}

export async function monitoringData(days: number) {
  const db = getDatabase();
  const where = { createdAt: { gte: new Date(Date.now() - days * 86400000) } };
  const [api, health, errors, failures, audits] = await Promise.all([
    db.serviceMetric.groupBy({ by: ["route", "status"], where: { ...where, kind: "API" },
      _count: { _all: true }, _avg: { durationMs: true }, _max: { durationMs: true } }),
    db.serviceMetric.groupBy({ by: ["status"], where: { ...where, kind: "HEALTH" }, _count: { _all: true } }),
    db.serviceMetric.findMany({ where: { ...where, kind: "ERROR" }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.auditLog.count({ where: { ...where, action: "LOGIN_FAILED" } }),
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take: 20, select: { action: true, resource: true, createdAt: true } }),
  ]);
  return { api, health, errors, failures, audits, processUptimeSeconds: Math.floor(process.uptime()) };
}