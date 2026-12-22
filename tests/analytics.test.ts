import { eventSchema } from "../src/lib/analytics/schema";
import { test } from "node:test";
import assert from "node:assert/strict";
import { commandCategory, safeReferrer, validSubject } from "../src/lib/analytics/events";

test("analytics accepts only bounded categories and published-content identifiers", () => {
  assert.equal(validSubject("APP_OPEN", "projects"), true);
  assert.equal(validSubject("APP_OPEN", "private"), false);
  assert.equal(validSubject("PROJECT_VIEW", "valid-project"), true);
  assert.equal(validSubject("ARTICLE_VIEW", "../../private"), false);
  assert.equal(validSubject("TERMINAL_CATEGORY", "navigation"), true);
  assert.equal(validSubject("TERMINAL_CATEGORY", "cat secret.txt"), false);
  assert.equal(validSubject("RESUME_DOWNLOAD", "unexpected"), false);
  assert.equal(eventSchema.safeParse({ kind: "PAGE_VIEW", subject: "desktop", rawInput: "secret" }).success, false);
  assert.equal(commandCategory("cat"), "content");
  assert.equal(commandCategory("some-private-command"), "other");
});

test("referrers retain only valid hostnames", () => {
  assert.equal(safeReferrer("EXAMPLE.COM"), "example.com");
  assert.equal(safeReferrer("https://example.com/private?q=secret"), undefined);
  assert.equal(safeReferrer("127.0.0.1"), undefined);
  assert.equal(safeReferrer("localhost"), undefined);
});