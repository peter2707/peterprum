import { test, expect } from "@playwright/test";

test("launcher searches, opens and closes applications", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open application launcher" }).click();
  const launcher = page.getByRole("dialog", { name: "Applications" });
  await expect(launcher).toBeVisible();
  await launcher.getByRole("textbox", { name: "Search applications" }).fill("projects");
  await launcher.getByRole("button", { name: "Projects" }).click();
  await expect(page.getByRole("group", { name: "Projects window controls" })).toBeVisible();
  await page.getByRole("button", { name: "Close Projects" }).click();
  await expect(page.getByRole("group", { name: "Projects window controls" })).toHaveCount(0);
});

test("public pages link to shareable project and article pages", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: "Peter Prum" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Portfolio pages" });
  await nav.getByRole("link", { name: "Projects" }).click();
  await page.getByRole("link", { name: /Workspace Shell/ }).click();
  await expect(page.getByRole("heading", { name: "Workspace Shell" })).toBeVisible();
  await nav.getByRole("link", { name: "Articles" }).click();
  await page.getByRole("link", { name: /Managing desktop window state/ }).click();
  await expect(page.getByRole("heading", { name: "Managing desktop window state" })).toBeVisible();
});

test("protected admin redirects to login and invalid contact is rejected", async ({ page, request }) => {
  await page.goto("/admin/monitoring");
  await expect(page).toHaveURL(/\/admin\/login/);
  const response = await request.post("/api/contact", {
    headers: { Origin: "http://127.0.0.1:3113" },
    data: { name: "", email: "invalid", message: "x" },
  });
  expect(response.status()).toBe(400);
});