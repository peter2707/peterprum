import { test } from "node:test";
import assert from "node:assert/strict";
import { getDatabase } from "../src/lib/database";
import { collectEvent } from "../src/lib/analytics/server";
import { monitored, monitoringData, recordMetric } from "../src/lib/monitoring";
import { dashboardData } from "../src/lib/cms/dashboard";

test("opt-in analytics, sessions and measured monitoring", { skip: process.env.RUN_ANALYTICS_DB_TESTS !== "1" }, async () => {
  const url = new URL(process.env.DATABASE_URL || "postgresql://invalid");
  assert.ok(["localhost", "127.0.0.1"].includes(url.hostname) && url.pathname === "/peter_port_test");
  const db = getDatabase();
  assert.equal(await db.siteSettings.count(), 0);
  assert.equal(await db.analyticsEvent.count(), 0);
  assert.equal(await db.serviceMetric.count(), 0);
  try {
    const headers = new Headers();
    const view = { kind: "PAGE_VIEW", subject: "desktop", device: "desktop", referrerHost: "example.com" };
    assert.equal((await collectEvent(view, headers)).status, 204);
    assert.equal(await db.analyticsEvent.count(), 0);
    await db.siteSettings.create({ data: { key: "site", values: { analyticsEnabled: true } } });
    assert.equal((await collectEvent(view, new Headers({ dnt: "1" }))).status, 204);
    assert.equal(await db.analyticsEvent.count(), 0);
    const first = await collectEvent(view, headers);
    assert.ok("token" in first && first.token);
    const second = await collectEvent({ kind: "APP_OPEN", subject: "projects", device: "desktop" }, headers, first.token);
    assert.equal(second.status, 204);
    assert.equal(await db.visitorSession.count(), 1);
    assert.equal((await collectEvent({ kind: "ARTICLE_VIEW", subject: "missing" }, headers)).status, 400);
    assert.equal((await collectEvent({ kind: "TERMINAL_CATEGORY", subject: "raw command" }, headers)).status, 400);
    await monitored("test", async () => new Response(null, { status: 201 }));
    await monitored("test", async () => new Response(null, { status: 503 }));
    await recordMetric({ kind: "HEALTH", route: "health", status: 200, durationMs: 2 });
    const monitoring = await monitoringData(7);
    assert.equal(monitoring.api.length, 2);
    assert.equal(monitoring.errors.length, 1);
    assert.equal(monitoring.health[0].status, 200);
    const dashboard = await dashboardData(7);
    assert.equal(dashboard.counts.PAGE_VIEW, 1);
    assert.equal(dashboard.unique, 1);
    assert.equal(dashboard.devices[0].device, "desktop");
    assert.equal(dashboard.referrers[0].referrerHost, "example.com");
  } finally {
    await db.analyticsEvent.deleteMany();
    await db.visitorSession.deleteMany();
    await db.serviceMetric.deleteMany();
    await db.siteSettings.deleteMany({ where: { key: "site" } });
    await db.authRateLimit.deleteMany();
    await db.$disconnect();
  }
});