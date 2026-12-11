import { defineConfig } from "vitest/config";
import path from "node:path";

const web = (p: string) => path.resolve(import.meta.dirname, p);
export default defineConfig({
  resolve: {
    alias: {
      "@engine": web("../engine"),
      "@formatters": web("../formatters"),
      "@spec": web("../openapi.json"),
      "@": web("."),
    },
  },
  test: { environment: "node", include: ["__tests__/**/*.test.ts"] },
});
