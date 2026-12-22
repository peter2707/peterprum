import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "../src/lib/auth/password";

test("passwords are salted and verified", async () => {
  const password = "a long test password for unit tests";
  const first = await hashPassword(password);
  const second = await hashPassword(password);
  assert.notEqual(first, second);
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword("incorrect password", first), false);
  assert.equal(await verifyPassword(password, "invalid"), false);
  assert.equal(await verifyPassword(password, null), false);
});

test("password length is bounded", async () => {
  await assert.rejects(hashPassword("short"));
  await assert.rejects(hashPassword("a".repeat(129)));
});
