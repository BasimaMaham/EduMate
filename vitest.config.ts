import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: { globalSetup: "tests/support/setup.ts", include: ["tests/{unit,db}/**/*.test.ts"], testTimeout: 30_000, hookTimeout: 30_000 },
});
