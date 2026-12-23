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

test("appearance preferences persist and lighting can be disabled", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Customize appearance" }).click();
  await page.getByRole("button", { name: "Light gray" }).click();
  await page.getByRole("checkbox", { name: "Animated lighting" }).uncheck();
  await expect(page.locator("html")).toHaveAttribute("data-wallpaper-style", "mist");
  await expect(page.locator("html")).toHaveAttribute("data-rgb-enabled", "false");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-wallpaper-style", "mist");
  await page.getByRole("button", { name: "Customize appearance" }).click();
  await page.getByRole("button", { name: "Restore defaults" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-rgb-enabled", "true");
});

test("music displays playback and loads the playlist player on request", async ({ page }) => {
  await page.route("**/api/music", route => route.fulfill({ json: {
    state: "playing", playlistId: "0123456789ABCDEFGHIJKL",
    track: { title: "Test track", artist: "Test artist", artwork: null, url: "https://open.spotify.com/track/0123456789ABCDEFGHIJKL" }
  } }));
  await page.goto("/");
  await page.getByRole("navigation", { name: "Application dock" }).getByRole("button", { name: "Music", exact: true }).click();
  await expect(page.getByText("Test track")).toBeVisible();
  await expect(page.getByText("Test artist")).toBeVisible();
  await expect(page.locator(".equalizer")).toBeVisible();
  await expect(page.locator(".spotify-player")).toHaveCount(0);
  await page.route("https://open.spotify.com/**", route => route.fulfill({ body: "Player" }));
  await page.getByRole("button", { name: "Show Spotify player" }).click();
  await expect(page.locator(".spotify-player")).toBeVisible();
});

test("GitHub and developer stats open from the dock", async ({ page }) => {
  await page.route("**/api/github", route => route.fulfill({ json: {
    state: "ready", username: "example", repos: [], events: [],
    calendar: { total: 1, weeks: [[{ date: "2026-01-01", contributionCount: 1 }]] }
  } }));
  await page.goto("/");
  const dock = page.getByRole("navigation", { name: "Application dock" });
  await dock.getByRole("button", { name: "GitHub activity" }).click();
  await expect(page.getByText("1 contributions in the past year")).toBeVisible();
  await dock.getByRole("button", { name: "Developer stats" }).click();
  await expect(page.getByRole("group", { name: "Developer stats window controls" })).toBeVisible();
});

test("window control icons are centered", async ({ page }) => {
  await page.goto("/");
  const controls = page.getByRole("group", { name: "About window controls" }).locator(".window-controls button");
  for (const button of await controls.all()) {
    const icon = button.locator("svg");
    const box = await button.boundingBox();
    const glyph = await icon.boundingBox();
    expect(box).not.toBeNull();
    expect(glyph).not.toBeNull();
    expect(Math.abs((box!.x + box!.width / 2) - (glyph!.x + glyph!.width / 2))).toBeLessThan(1);
    expect(Math.abs((box!.y + box!.height / 2) - (glyph!.y + glyph!.height / 2))).toBeLessThan(1);
  }
});

test("RGB wallpaper designs can be previewed and saved", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Customize appearance" }).click();
  const window = page.getByRole("group", { name: "Appearance window controls" });
  const box = await window.boundingBox();
  expect(box!.width).toBeGreaterThan(700);
  await page.getByRole("button", { name: "RGB", exact: true }).click();
  await expect(page.getByRole("button", { name: /Prism terrain/ })).toBeVisible();
  if (process.env.CAPTURE_RGB_PREVIEW) await page.screenshot({ path: "docs/rgb-wallpaper-preview.png" });
  await page.getByRole("button", { name: /Aurora ribbons/ }).click();
  await expect(page.getByRole("button", { name: /Aurora ribbons/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".rgb-wallpaper canvas")).toBeVisible();
  await page.reload();
  await expect(page.locator(".rgb-wallpaper canvas")).toBeVisible();
  await page.getByRole("button", { name: "Customize appearance" }).click();
  await expect(page.getByRole("button", { name: /Aurora ribbons/ })).toHaveAttribute("aria-pressed", "true");
});

test("cinematic RGB designs render and persist", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/");
  await page.getByRole("button", { name: "Customize appearance" }).click();
  await page.getByRole("button", { name: "RGB", exact: true }).click();
  await expect(page.getByRole("button", { name: /Spectral knot/ })).toBeVisible();
  await page.getByRole("button", { name: /Gravity well/ }).click();
  await expect(page.getByRole("button", { name: /Gravity well/ })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await page.getByRole("button", { name: "Customize appearance" }).click();
  await expect(page.getByRole("button", { name: /Gravity well/ })).toHaveAttribute("aria-pressed", "true");
  if (process.env.CAPTURE_RGB_ARTWORK) {
    await page.addStyleTag({ content: ".rgb-design .rgb-canvas { width: 1000px !important; height: 600px !important; aspect-ratio: auto !important; }" });
    const canvases = page.locator(".rgb-design .rgb-canvas");
    await expect.poll(() => canvases.first().evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThanOrEqual(1000);
    const { writeFile } = await import("node:fs/promises");
    for (const [index, name] of ["spectral-knot", "gravity-well", "electric-bloom"].entries()) {
      const data = await canvases.nth(index).evaluate((c: HTMLCanvasElement) => c.toDataURL("image/png").split(",")[1]);
      await writeFile("docs/" + name + ".png", Buffer.from(data, "base64"));
    }
  }
});

test("desktop effects and new wallpapers persist", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Customize appearance" }).click();
  await page.getByRole("button", { name: "RGB", exact: true }).click();
  for (const name of ["Quantum field", "Chromatic ocean", "Neon city", "Fractal universe"]) {
    await expect(page.getByRole("button", { name: new RegExp(name) })).toBeVisible();
  }
  await page.getByRole("button", { name: /Neon city/ }).click();
  await page.getByLabel("Custom cursor").uncheck();
  await page.getByLabel("Window animations").uncheck();
  await page.getByLabel("Reactive wallpaper").uncheck();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-custom-cursor", "false");
  await expect(page.locator("html")).toHaveAttribute("data-window-animations", "false");
  await expect(page.locator("html")).toHaveAttribute("data-reactive-wallpaper", "false");
  await page.getByRole("button", { name: "Customize appearance" }).click();
  await expect(page.getByRole("button", { name: /Neon city/ })).toHaveAttribute("aria-pressed", "true");
  if (process.env.CAPTURE_LANDSCAPES) {
    await page.addStyleTag({ content: ".rgb-design .rgb-canvas { width: 1000px !important; height: 600px !important; aspect-ratio: auto !important; }" });
    const { writeFile } = await import("node:fs/promises");
    for (const [label, file] of [["Quantum field", "quantum-field"], ["Chromatic ocean", "chromatic-ocean"], ["Neon city", "neon-city"], ["Fractal universe", "fractal-universe"]]) {
      const canvas = page.getByRole("button", { name: new RegExp(label) }).locator("canvas");
      await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThanOrEqual(1000);
      const data = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL("image/png").split(",")[1]);
      await writeFile("docs/" + file + ".png", Buffer.from(data, "base64"));
    }
  }
});

test("system monitor samples and pauses", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Application dock" }).getByRole("button", { name: "System Monitor" }).click();
  const monitor = page.getByRole("region", { name: "System Monitor" });
  await expect(monitor.getByText(/\d+ fps/)).toBeVisible({ timeout: 10000 });
  await monitor.getByRole("button", { name: "Pause" }).click();
  await expect(monitor.getByText(/Last 30 samples · Paused/)).toBeVisible();
});

test("secret key sequence unlocks a wallpaper", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Quick settings" }).click();
  await page.getByRole("button", { name: "Close settings" }).click();
  for (const key of ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]) {
    await page.keyboard.press(key);
  }
  await expect(page.getByRole("status").filter({ hasText: "Secret unlocked" })).toBeVisible();
  await expect(page.locator(".rgb-wallpaper canvas")).toBeVisible();
});

test("wallpaper responds to a click on the desktop", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByRole("button", { name: "Quick settings" }).click();
  await page.getByRole("button", { name: "Close settings" }).click();
  const surface = page.locator(".desktop-surface");
  await surface.click({ position: { x: 5, y: 100 } });
  await expect(page.locator(".wallpaper-ripple")).toBeAttached();
  await expect(page.locator(".wallpaper-ripple")).toHaveCount(0, { timeout: 3000 });
});
