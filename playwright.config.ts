import { defineConfig, devices } from "@playwright/test";

const channel = process.env.PLAYWRIGHT_CHANNEL;
const browser = channel ? { channel } : {};
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://127.0.0.1:3113", trace: "retain-on-failure", reducedMotion: "reduce" },
  projects: [
    { name: "desktop", testMatch: [/shared\.spec\.ts/, /desktop\.spec\.ts/], use: { ...devices["Desktop Chrome"], ...browser } },
    { name: "mobile", testMatch: [/shared\.spec\.ts/, /mobile\.spec\.ts/], use: { ...devices["Pixel 5"], ...browser } },
  ],
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3113",
    url: "http://127.0.0.1:3113",
    reuseExistingServer: false,
    timeout: 120000,
    env: {
      DATABASE_URL: "",
      AUTH_SECRET: "phase13-test-only-secret-at-least-32-characters",
      SITE_URL: "http://127.0.0.1:3113",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});