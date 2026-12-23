import { test, expect } from "@playwright/test";

test("live preview follows fields and renders formatting", async ({ page }) => {
  await page.goto("/");
  const preview = page.getByRole("complementary", { name: "" });
  await expect(preview).toContainText("Initial description");
  const description = page.locator('textarea[name="description"]');
  await description.fill("A useful description");
  await description.selectText();
  await page.getByRole("toolbar", { name: "Description formatting" }).getByRole("button", { name: "Bold" }).click();
  await expect(preview.locator("strong")).toHaveText("A useful description");
  await page.locator('textarea[name="architecture"]').fill("A modular architecture");
  await expect(preview).toContainText("A modular architecture");
  await expect(preview).not.toContainText("A useful description");
  await page.getByLabel("Preview field").selectOption("description");
  await expect(preview.locator("strong")).toHaveText("A useful description");
  await page.getByLabel("Title", { exact: false }).first().fill("Updated title");
  await expect(preview.getByRole("heading", { name: "Updated title" })).toBeVisible();
});
