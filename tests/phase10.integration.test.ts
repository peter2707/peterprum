import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { getDatabase } from "../src/lib/database";
import { submitContact } from "../src/lib/contact";
import { validateFile, storeFile, readLocal, removeFile, isPublicBlob, maxFileBytes } from "../src/lib/media/files";
import { publishedArticles } from "../src/lib/content/articles";

test("file validation and local storage", async () => {
  const pdf = Buffer.from("%PDF-1.7\nTest document");
  assert.equal(validateFile(pdf, "application/pdf", true).kind, "RESUME");
  assert.throws(() => validateFile(pdf, "image/png", false));
  assert.throws(() => validateFile(pdf, "image/svg+xml", false));
  assert.throws(() => validateFile(Buffer.alloc(maxFileBytes + 1), "application/pdf", false));
  assert.equal(isPublicBlob("https://evil.example/"), false);
  assert.equal(isPublicBlob("https://abc.public.blob.vercel-storage.com/portfolio/a.pdf"), true);
  process.env.MEDIA_STORAGE = "local";
  const key = await storeFile(pdf, "application/pdf", "pdf");
  try { assert.deepEqual(await readLocal(key), pdf); } finally { await removeFile(key); }
});

test("contact rate limits and published articles", { skip: process.env.RUN_PHASE10_DB_TESTS !== "1" }, async () => {
  const url = new URL(process.env.DATABASE_URL || "postgresql://invalid");
  assert.ok(["localhost", "127.0.0.1"].includes(url.hostname) && url.pathname === "/peter_port_test");
  const db = getDatabase();
  assert.equal(await db.siteSettings.count(), 0);
  const marker = randomUUID();
  const input = { name: "Test", email: "test@example.invalid", message: "Test contact message " + marker, website: "" };
  const headers = new Headers({ "x-forwarded-for": marker });
  const created: string[] = [];
  try {
    assert.equal((await submitContact({ ...input, email: "invalid" }, headers)).status, 400);
    assert.equal((await submitContact({ ...input, website: "bot" }, headers)).status, 200);
    assert.equal(await db.contactMessage.count({ where: { message: input.message } }), 0);
    for (let i = 0; i < 5; i++) assert.equal((await submitContact(input, headers)).status, 200);
    assert.equal((await submitContact(input, headers)).status, 429);
    assert.equal(await db.contactMessage.count({ where: { message: input.message, status: "UNREAD" } }), 5);
    for (const status of ["DRAFT", "PUBLISHED"] as const) {
      const article = await db.article.create({ data: { slug: marker + "-" + status.toLowerCase(), title: "Test", body: "# Test", status } });
      created.push(article.id);
    }
    const articles = await publishedArticles();
    assert.ok(articles.some(a => a.slug === marker + "-published"));
    assert.ok(!articles.some(a => a.slug === marker + "-draft"));
    await db.siteSettings.create({ data: { key: "site", values: { contactEnabled: false } } });
    assert.equal((await submitContact(input, headers)).status, 403);
  } finally {
    await db.siteSettings.deleteMany({ where: { key: "site" } });
    await db.contactMessage.deleteMany({ where: { message: input.message } });
    await db.article.deleteMany({ where: { id: { in: created } } });
    await db.authRateLimit.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    await db.$disconnect();
  }
});