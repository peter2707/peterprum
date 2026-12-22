import { test } from "node:test";
import assert from "node:assert/strict";

test("public pages expose security headers and canonical metadata", { skip: process.env.RUN_PHASE12_HTTP_TESTS !== "1" }, async () => {
  const base = process.env.TEST_BASE_URL || "http://localhost:3111";
  const origin = process.env.TEST_SITE_URL || "https://portfolio.example";
  for (const path of ["/", "/about", "/projects", "/articles", "/education", "/experience", "/contact"]) {
    const response = await fetch(base + path, { headers: { "user-agent": "Googlebot" } });
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get("content-security-policy") || "", /object-src 'none'/);
    assert.equal(response.headers.get("x-content-type-options"), "nosniff");
    const html = await response.text();
    assert.ok(html.includes('id="main-content"'), path);
    assert.ok(html.includes('rel="canonical"'), path);
    assert.ok(html.includes(origin + (path === "/" ? "" : path)), path);
  }
  const robots = await (await fetch(base + "/robots.txt")).text();
  assert.match(robots, /Disallow: \/admin/i);
  assert.ok(robots.includes(origin + "/sitemap.xml"));
  const sitemap = await (await fetch(base + "/sitemap.xml")).text();
  assert.ok(sitemap.includes(origin + "/projects"));
  assert.ok(!sitemap.includes("/admin"));
  if (process.env.TEST_SEEDED_CONTENT === "1") {
    for (const path of ["/projects/workspace-shell", "/articles/window-state"]) {
      const response = await fetch(base + path);
      assert.equal(response.status, 200, path);
      assert.ok((await response.text()).includes(origin + path), path);
      assert.ok(sitemap.includes(origin + path), path);
    }
    assert.equal((await fetch(base + "/projects/private-draft")).status, 404);
    assert.equal((await fetch(base + "/articles/private-draft")).status, 404);
    assert.ok(!sitemap.includes("private-draft"));
  }
  const admin = await fetch(base + "/admin/login");
  assert.match(admin.headers.get("x-robots-tag") || "", /noindex/);
  assert.equal((await fetch(base + "/projects/nonexistent")).status, 404);
  assert.equal((await fetch(base + "/articles/nonexistent")).status, 404);
});