import { test } from "node:test";
import assert from "node:assert/strict";
import { getDatabase } from "../src/lib/database";

test("health, analytics cookie and protected monitoring over HTTP", { skip: process.env.RUN_ANALYTICS_HTTP_TESTS !== "1" }, async () => {
  const url = new URL(process.env.DATABASE_URL || "postgresql://invalid");
  assert.ok(["localhost", "127.0.0.1"].includes(url.hostname) && url.pathname === "/peter_port_test");
  const db = getDatabase();
  assert.equal(await db.siteSettings.count(), 0);
  const base = process.env.TEST_BASE_URL || "http://localhost:3110";
  const jar = new Map<string, string>();
  async function request(path: string, options: RequestInit = {}) {
    const headers = new Headers(options.headers);
    if (jar.size) headers.set("cookie", [...jar].map(([k, v]) => k + "=" + v).join("; "));
    const response = await fetch(base + path, { ...options, headers, redirect: "manual" });
    for (const cookie of response.headers.getSetCookie()) {
      const pair = cookie.split(";")[0]; const index = pair.indexOf("=");
      if (index > 0) jar.set(pair.slice(0, index), pair.slice(index + 1));
    }
    return response;
  }
  try {
    const health = await request("/api/health");
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: "ok" });
    const event = { kind: "PAGE_VIEW", subject: "desktop", device: "desktop" };
    const send = () => request("/api/analytics", { method: "POST", headers: { "Content-Type": "application/json", Origin: base }, body: JSON.stringify(event) });
    assert.equal((await send()).status, 204);
    assert.equal(jar.has("pp-visitor"), false);
    await db.siteSettings.create({ data: { key: "site", values: { analyticsEnabled: true } } });
    assert.equal((await send()).status, 204);
    assert.ok(jar.has("pp-visitor"));
    assert.equal((await send()).status, 204);
    assert.equal(await db.visitorSession.count(), 1);
    const csrf = await request("/api/auth/csrf");
    const { csrfToken } = await csrf.json() as { csrfToken: string };
    await request("/api/auth/callback/credentials", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: base },
      body: new URLSearchParams({ csrfToken, email: process.env.ADMIN_EMAIL!, password: process.env.ADMIN_PASSWORD!, callbackUrl: base }) });
    const page = await request("/admin/monitoring");
    assert.equal(page.status, 200);
    assert.match(await page.text(), /API responses/);
    assert.ok(await db.serviceMetric.count({ where: { kind: "HEALTH", status: 200 } }));
    assert.ok(await db.serviceMetric.count({ where: { kind: "API", route: "analytics" } }));
  } finally { await db.$disconnect(); }
});