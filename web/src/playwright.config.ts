// playwright.config.ts
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  retries: 1,
  use: {
    baseURL: "http://localhost:3000", // seu projeto rodando
    headless: true,
  },
  reporter: [["list"], ["html", { outputFolder: "playwright-report" }]],
});
