import { test, expect } from "@playwright/test";

test("mobile windows fit the viewport and settings persist", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open application launcher" }).click();
  await page.getByRole("dialog", { name: "Applications" }).getByRole("button", { name: "Projects" }).click();
  const controls = page.getByRole("group", { name: "Projects window controls" });
  await expect(controls).toBeVisible();
  await expect(page.getByRole("button", { name: "Maximize Projects" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
  await page.getByRole("button", { name: "Close Projects" }).click();
  await page.getByRole("button", { name: "Quick settings" }).click();
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});