import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/frontend/main-ui-kit/__tests__/**/*.test.{js,jsx}"],
    setupFiles: ["src/frontend/main-ui-kit/__tests__/setup.js"],
  },
});
