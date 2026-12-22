import { test } from "node:test";
import assert from "node:assert/strict";

test("contact, protected media and article HTTP routes", { skip: process.env.RUN_PHASE10_HTTP_TESTS !== "1" }, async () => {
  const base = process.env.TEST_BASE_URL || "http://localhost:3109";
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
  const denied = await request("/api/admin/media", { method: "POST" });
  assert.equal(denied.status, 401);
  const csrfResponse = await request("/api/auth/csrf");
  const { csrfToken } = await csrfResponse.json() as { csrfToken: string };
  const login = await request("/api/auth/callback/credentials", { method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Origin: base },
    body: new URLSearchParams({ csrfToken, email: process.env.ADMIN_EMAIL!, password: process.env.ADMIN_PASSWORD!, callbackUrl: base }),
  });
  assert.ok([200, 302, 303].includes(login.status));
  const media = new FormData();
  media.set("file", new File(["%PDF-1.7\nTest PDF"], "test.pdf", { type: "application/pdf" }));
  media.set("kind", "RESUME");
  const upload = await request("/api/admin/media", { method: "POST", headers: { Origin: base }, body: media });
  assert.equal(upload.status, 200, await upload.clone().text());
  const { id } = await upload.json() as { id: string };
  const download = await request("/media/" + id);
  assert.equal(download.status, 200);
  assert.equal(await download.text(), "%PDF-1.7\nTest PDF");
  for (const path of ["/admin/media", "/admin/inbox", "/articles"]) {
    const response = await request(path);
    assert.equal(response.status, 200, path);
    assert.ok((await response.text()).length > 500);
  }
  const contact = await request("/api/contact", { method: "POST", headers: { "Content-Type": "application/json", Origin: base },
    body: JSON.stringify({ name: "Test", email: "test@example.invalid", message: "HTTP integration test message." }) });
  assert.equal(contact.status, 200);
  const invalid = await request("/api/contact", { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example" },
    body: JSON.stringify({ name: "Test" }) });
  assert.equal(invalid.status, 403);
});