import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/editor",
  testMatch: "*.spec.ts",
  use: { baseURL: "http://127.0.0.1:3114", channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: { command: "npm run editor:serve", url: "http://127.0.0.1:3114", reuseExistingServer: false, timeout: 30000 },
});
