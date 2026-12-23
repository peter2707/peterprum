import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";

const path = (value: string) => fileURLToPath(new URL(value, import.meta.url));
export default defineConfig({
  root: path("./"),
  resolve: { alias: [
    { find: /^@\/app\/admin\/content\/actions$/, replacement: path("./actions.ts") },
    { find: /^next\/image$/, replacement: path("./image.tsx") },
    { find: "@", replacement: path("../../src") },
  ] },
  esbuild: { jsx: "automatic" },
});
