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
  await expect(controls).toBeHidden();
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
test("About opens once and the logo focuses the same window", async ({ page }) => {
  await page.goto("/");
  const controls = page.getByRole("group", { name: "About window controls" });
  await expect(controls).toHaveCount(1);
  await page.getByRole("navigation", { name: "Application dock" }).getByRole("button", { name: "About", exact: true }).click();
  await page.getByRole("button", { name: /peterprum home/i }).click();
  await expect(controls).toHaveCount(1);
  await expect(controls).toBeVisible();
});

test("terminal controls and light theme update together", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Application dock" }).getByRole("button", { name: "Terminal" }).click();
  await expect(page.locator(".xterm-helper-textarea")).toBeAttached();
  await expect(page.getByRole("button", { name: "Close Terminal" })).toHaveClass(/traffic-close/);
  await page.getByRole("button", { name: "Quick settings" }).click();
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.locator(".terminal-container")).toHaveCSS("background-color", "rgb(225, 230, 235)");
});

test("light mode uses gray icons and right-aligned window controls", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Quick settings" }).click();
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.getByRole("button", { name: "Close settings" }).click();
  const bar = page.getByRole("group", { name: "About window controls" });
  const bounds = await bar.boundingBox();
  const close = await bar.getByRole("button", { name: "Close About" }).boundingBox();
  expect(close!.x).toBeGreaterThan(bounds!.x + bounds!.width / 2);
  await expect(page.locator(".shortcut.selected .app-icon")).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(page.locator(".shortcut:not(.selected) .app-icon").first()).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(page.getByRole("navigation", { name: "Application dock" }).getByRole("button", { name: "Projects" }))
    .toHaveCSS("color", "rgb(83, 90, 101)");
});

test("terminal keeps its input when minimized", async ({ page }) => {
  await page.goto("/");
  const dock = page.getByRole("navigation", { name: "Application dock" });
  await dock.getByRole("button", { name: "Terminal" }).click();
  const input = page.locator(".xterm-helper-textarea");
  await input.waitFor({ state: "attached" });
  await input.focus();
  await page.keyboard.type("help");
  await page.getByRole("button", { name: "Minimize Terminal" }).click();
  await dock.getByRole("button", { name: "Terminal" }).click();
  await expect(page.getByRole("group", { name: "Terminal window controls" })).toBeVisible();
  await expect(page.locator(".xterm-rows")).toContainText(/visitor.*terminal/);
  await input.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".xterm-rows")).toContainText(/commands|Available/i);
});

test("terminal shares other window title bar colors in both themes", async ({ page }) => {
  await page.goto("/");
  const dock = page.getByRole("navigation", { name: "Application dock" });
  await dock.getByRole("button", { name: "Projects" }).click();
  await dock.getByRole("button", { name: "Terminal" }).click();
  const projects = page.getByRole("group", { name: "Projects window controls" });
  const terminal = page.getByRole("group", { name: "Terminal window controls" });
  await expect(terminal).toHaveCSS("background-color", "rgb(48, 48, 48)");
  await expect(projects).toHaveCSS("background-color", "rgb(48, 48, 48)");
  await page.getByRole("button", { name: "Quick settings" }).click();
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(terminal).toHaveCSS("background-color", "rgb(203, 212, 221)");
  await expect(projects).toHaveCSS("background-color", "rgb(203, 212, 221)");
});

test("window and settings controls retain their colors and visible icons", async ({ page }) => {
  await page.goto("/");
  const close = page.getByRole("button", { name: "Close About" });
  await expect(close.locator("svg")).toHaveCSS("opacity", "1");
  await close.hover();
  await expect(close).toHaveCSS("background-color", "rgb(255, 96, 92)");
  await page.getByRole("button", { name: "Quick settings" }).click();
  await expect(page.getByRole("button", { name: "Close settings" })).toHaveCSS("background-color", "rgb(189, 48, 56)");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.getByRole("button", { name: "Close settings" })).toHaveCSS("background-color", "rgb(189, 48, 56)");
});
