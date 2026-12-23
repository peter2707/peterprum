import { test } from "node:test";
import assert from "node:assert/strict";
import { adminAccountInput } from "../src/lib/auth/admin-accounts";
import { markdownText } from "../src/lib/content/markdown-text";

test("administrator input normalizes email and rejects weak or mismatched passwords", () => {
  const input = { email: " ADMIN@EXAMPLE.COM ", password: "a sufficiently long password", confirmation: "a sufficiently long password" };
  const parsed = adminAccountInput.parse(input);
  assert.equal(parsed.email, "admin@example.com");
  assert.equal(adminAccountInput.safeParse({ ...input, password: "short", confirmation: "short" }).success, false);
  assert.equal(adminAccountInput.safeParse({ ...input, confirmation: "different" }).success, false);
  assert.equal(adminAccountInput.safeParse({ ...input, email: "invalid" }).success, false);
});

test("card excerpts remove editor formatting", () => {
  assert.equal(markdownText("## Overview\n**Cloud** and _data_ [docs](https://example.com)"), "Overview Cloud and data docs");
});
