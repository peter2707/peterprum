import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    environment: "node",
    coverage: {
      provider: "v8", reporter: ["text", "html", "lcov"],
      include: ["src/components/desktop/window-store.ts", "src/components/virtual/{commands,filesystem}.ts",
        "src/lib/{auth/password,analytics/events,seo,cms/validation}.ts"],
      thresholds: { lines: 65, branches: 50 },
    },
  },
});