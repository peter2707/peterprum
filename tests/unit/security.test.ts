import { describe, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/database", () => ({ getDatabase: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error("redirect:" + path); } }));

import { auth } from "@/auth";
import { getDatabase } from "@/lib/database";
import { getAdministrator, requireAdministrator } from "@/lib/auth/authorize";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { parseContentForm } from "@/lib/cms/validation";
import { commandCategory, safeReferrer, validSubject } from "@/lib/analytics/events";
import { structuredJson } from "@/lib/seo";

describe("authorization", () => {
  test("rejects missing sessions and database failures", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    await expect(getAdministrator()).resolves.toBeNull();
    await expect(requireAdministrator()).rejects.toThrow("redirect:/admin/login");
    vi.mocked(auth).mockResolvedValue({ user: { id: "admin" } } as never);
    vi.mocked(getDatabase).mockImplementation(() => { throw new Error("offline"); });
    await expect(getAdministrator()).resolves.toBeNull();
  });
  test("requires an existing administrator", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "admin" } } as never);
    const findUnique = vi.fn().mockResolvedValue({ id: "admin", email: "test@example.invalid", role: "ADMIN" });
    vi.mocked(getDatabase).mockReturnValue({ administrator: { findUnique } } as never);
    await expect(requireAdministrator()).resolves.toMatchObject({ id: "admin" });
    findUnique.mockResolvedValue(null as never);
    await expect(requireAdministrator()).rejects.toThrow("redirect:/admin/login");
  });
});
test("password hashes are salted and bounded", async () => {
  const password = "long test password for testing";
  const hash = await hashPassword(password);
  expect(await verifyPassword(password, hash)).toBe(true);
  expect(await verifyPassword("wrong", hash)).toBe(false);
  await expect(hashPassword("short")).rejects.toThrow();
});
test("CMS rejects unsafe URLs and invalid slugs", () => {
  const form = new FormData();
  form.set("label", "Website"); form.set("url", "javascript:alert(1)"); form.set("status", "DRAFT");
  expect(() => parseContentForm("socialLinks", form)).toThrow();
  const article = new FormData();
  article.set("title", "Test"); article.set("slug", "../private"); article.set("body", "Body"); article.set("status", "DRAFT");
  expect(() => parseContentForm("articles", article)).toThrow();
});
test("analytics and structured data reject sensitive inputs", () => {
  expect(commandCategory("secret")).toBe("other");
  expect(validSubject("TERMINAL_CATEGORY", "cat password")).toBe(false);
  expect(safeReferrer("https://example.com/private")).toBeUndefined();
  expect(structuredJson({ value: "</script>" })).not.toContain("<");
});