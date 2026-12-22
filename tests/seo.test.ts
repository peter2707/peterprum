import { test } from "node:test";
import assert from "node:assert/strict";
import { pageMetadata, siteOrigin, structuredJson } from "../src/lib/seo";

test("structured data cannot close its script element", () => {
  const value = { name: "</script><script>alert('x')</script>&" };
  const json = structuredJson(value);
  assert.ok(!json.includes("<"));
  assert.ok(!json.includes("&"));
  assert.deepEqual(JSON.parse(json), value);
});

test("canonical origins are validated", () => {
  const saved = { url: process.env.SITE_URL, vercel: process.env.VERCEL_PROJECT_PRODUCTION_URL };
  try {
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    process.env.SITE_URL = "https://portfolio.example";
    assert.equal(siteOrigin(), "https://portfolio.example");
    assert.deepEqual(pageMetadata("About", "Profile", "/about").alternates, { canonical: "https://portfolio.example/about" });
    for (const invalid of ["http://example.com", "https://example.com/path", "https://user:pass@example.com", "javascript:alert(1)"]) {
      process.env.SITE_URL = invalid;
      assert.equal(siteOrigin(), undefined);
    }
  } finally {
    if (saved.url === undefined) delete process.env.SITE_URL; else process.env.SITE_URL = saved.url;
    if (saved.vercel === undefined) delete process.env.VERCEL_PROJECT_PRODUCTION_URL; else process.env.VERCEL_PROJECT_PRODUCTION_URL = saved.vercel;
  }
});