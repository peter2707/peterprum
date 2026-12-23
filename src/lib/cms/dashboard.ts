import "server-only";
import { getDatabase } from "@/lib/database";

export async function dashboardData(days: number) {
  const db = getDatabase();
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - days + 1);
  const where = { createdAt: { gte: start } };
  const previousStart = new Date(start);
  previousStart.setUTCDate(previousStart.getUTCDate() - days);
  const [events, daily, unique, activity, projects, articles, messages, health, failedLogins, previousViews] = await Promise.all([
    db.analyticsEvent.groupBy({ by: ["kind"], where, _count: { _all: true } }),
    db.$queryRaw<{ day: string; count: number }[]>`
      SELECT TO_CHAR("createdAt", 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
      FROM "AnalyticsEvent" WHERE "kind" = 'PAGE_VIEW' AND "createdAt" >= ${start}
      GROUP BY 1 ORDER BY 1
    `,
    db.analyticsEvent.groupBy({ by: ["visitorSessionId"], where: { ...where, kind: "PAGE_VIEW", visitorSessionId: { not: null } } }),
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take: 10, select: { action: true, resource: true, createdAt: true } }),
    db.project.count({ where: { status: "PUBLISHED" } }),
    db.article.count({ where: { status: "PUBLISHED" } }),
    db.contactMessage.count({ where: { ...where, status: "UNREAD" } }),
    db.$queryRaw`SELECT 1`,
    db.auditLog.count({ where: { ...where, action: "LOGIN_FAILED" } }),
    db.analyticsEvent.count({ where: { kind: "PAGE_VIEW", createdAt: { gte: previousStart, lt: start } } }),
  ]);
  const usage = await db.analyticsEvent.groupBy({ by: ["kind", "subject"], where, _count: { _all: true },
    orderBy: { _count: { subject: "desc" } }, take: 12 });
  const [popularProjects, popularArticles] = await Promise.all(["PROJECT_VIEW", "ARTICLE_VIEW"].map(async (kind) => {
    const rows = await db.analyticsEvent.groupBy({ by: ["subject"], where: { ...where, kind: kind as "PROJECT_VIEW" | "ARTICLE_VIEW", subject: { not: null } }, _count: { subject: true }, orderBy: { _count: { subject: "desc" } }, take: 5 });
    return rows.map((row) => ({ subject: row.subject || "", count: row._count.subject }));
  }));
  const [devices, referrers] = await Promise.all([
    db.analyticsEvent.groupBy({ by: ["device"], where: { ...where, kind: "PAGE_VIEW", device: { not: null } }, _count: { _all: true } }),
    db.analyticsEvent.groupBy({ by: ["referrerHost"], where: { ...where, kind: "PAGE_VIEW", referrerHost: { not: null } },
      _count: { referrerHost: true }, orderBy: { _count: { referrerHost: "desc" } }, take: 5 }),
  ]);
  const counts = Object.fromEntries(events.map((entry) => [entry.kind, entry._count._all]));
  const chart = Array.from({ length: days }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + index);
    const day = date.toISOString().slice(0, 10);
    return { day, views: daily.find((entry) => entry.day === day)?.count || 0 };
  });
  return { counts, chart, previousViews, unique: unique.length, activity: activity.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() })),
    devices, referrers, popularProjects, popularArticles, projects, articles, messages, failedLogins, healthy: Boolean(health), usage: usage.map((item) => ({ ...item, count: item._count._all })) };
}