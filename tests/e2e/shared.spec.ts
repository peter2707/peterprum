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
  const sections = page.getByRole("navigation", { name: "About sections" });
  await sections.getByRole("link", { name: "Work" }).click();
  await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();
  await page.getByRole("link", { name: /Workspace Shell/ }).click();
  await expect(page.getByRole("heading", { name: "Workspace Shell" })).toBeVisible();
  await expect(page.locator(".project-experience")).toBeVisible();
  await page.getByRole("link", { name: "Back to portfolio projects" }).first().click();
  await expect(page).toHaveURL(/\/about#work/);
  await page.goto("/articles");
  await page.getByRole("link", { name: /Managing desktop window state/ }).click();
  await expect(page.getByRole("heading", { name: "Managing desktop window state" })).toBeVisible();
});

test("protected admin redirects to login and invalid contact is rejected", async ({ page, request }) => {
  await page.goto("/admin/monitoring");
  await expect(page).toHaveURL(/\/admin\/login/);
  await expect(page.getByRole("heading", { name: "Log in", exact: true })).toBeVisible();
  const response = await request.post("/api/contact", {
    headers: { Origin: "http://127.0.0.1:3113" },
    data: { name: "", email: "invalid", message: "x" },
  });
  expect(response.status()).toBe(400);
});
test("brand logo and legacy theme preference work", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("peter-port-theme", "light"));
  await page.goto("/");
  const logo = page.locator(".brand-mark img");
  await expect(logo).toBeVisible();
  await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect.poll(() => page.evaluate(() => localStorage.getItem("peterprum-theme"))).toBe("light");
});

test("About sculpture motion can be paused", async ({ page }) => {
  await page.goto("/about");
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect(page.getByRole("button", { name: "Resume motion" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Resume motion" }).click();
  await expect(page.getByRole("button", { name: "Pause motion" })).toHaveAttribute("aria-pressed", "false");
});

test("About sections reveal when scrolled with motion enabled", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/about");
  const work = page.locator("#work");
  await expect(work).toHaveClass(/reveal-ready/);
  await page.getByRole("navigation", { name: "About sections" }).getByRole("link", { name: "Work" }).click();
  await expect(work).toHaveClass(/reveal-visible/);
  await expect(page.locator(".about-nav")).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(page.locator(".about-nav")).toHaveCSS("position", "sticky");
});

test("admin and portfolio share the selected theme", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Quick settings" }).click();
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.goto("/admin/login");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Quick settings" }).click();
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});

test("theme changes synchronize across tabs", async ({ page, context }) => {
  await page.goto("/");
  const admin = await context.newPage();
  await admin.goto("/admin/login");
  await admin.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Quick settings" }).click();
  await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible();
  await admin.close();
});

test("RGB edges respect reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const panel = page.locator(".system-panel");
  await expect(panel).toHaveCSS("background-color", "rgb(25, 25, 25)");
  const animation = await panel.evaluate(el => getComputedStyle(el, "::after").animationName);
  expect(animation).toBe("none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect.poll(() => panel.evaluate(el => getComputedStyle(el, "::after").animationName)).toBe("rgb-edge-flow");
});
