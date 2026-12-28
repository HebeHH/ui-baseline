import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  resolve: { alias: [{ find: /^ui-baseline\/css\//, replacement: fileURLToPath(new URL("./src/css/", import.meta.url)) }] },
  test: { environment: "jsdom", include: ["test/**/*.test.{ts,tsx}"], css: false },
});
