import { test, expect } from "@playwright/test";

test("windows support keyboard movement, maximize and dock restoration", async ({ page }) => {
  await page.goto("/");
  const dock = page.getByRole("navigation", { name: "Application dock" });
  await dock.getByRole("button", { name: "Projects" }).click();
  const controls = page.getByRole("group", { name: "Projects window controls" });
  await expect(controls).toBeVisible();
  const before = await controls.boundingBox();
  await controls.focus();
  await controls.press("ArrowLeft");
  await expect.poll(async () => (await controls.boundingBox())?.x).toBeLessThan(before!.x);
  await page.getByRole("button", { name: "Maximize Projects" }).click();
  await page.getByRole("button", { name: "Restore Projects" }).click();
  await page.getByRole("button", { name: "Minimize Projects" }).click();
  await expect(controls).toHaveCount(0);
  await dock.getByRole("button", { name: "Projects" }).click();
  await expect(controls).toBeVisible();
});

test("terminal opens applications and files display previews", async ({ page }) => {
  await page.goto("/");
  const dock = page.getByRole("navigation", { name: "Application dock" });
  await dock.getByRole("button", { name: "Terminal" }).click();
  const input = page.locator(".xterm-helper-textarea");
  await input.waitFor({ state: "attached" });
  await input.focus();
  await page.keyboard.type("open projects");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("group", { name: "Projects window controls" })).toBeVisible();
  await dock.getByRole("button", { name: "Files" }).click();
  const files = page.getByRole("region", { name: "Files", exact: true });
  await files.getByRole("button", { name: "projects", exact: true }).click();
  await files.getByRole("button", { name: /workspace-shell/i }).click();
  await expect(files.getByRole("region", { name: "File preview" })).toBeVisible();
});