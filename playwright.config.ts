// playwright.config.ts (na raiz C:\SiteEcommerce-main)
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "web/src/tests/e2e",
  testMatch: /.*\.spec\.ts/,   // combina com smoke.spec.ts
  use: {
    headless: true,
    viewport: { width: 1280, height: 720 },
    video: "retain-on-failure",
  },
  // (opcional) suba seu app automaticamente antes dos testes:
  // Se sua app roda na pasta web com `npm run dev`
  // 1) adicione no package.json da RAIZ:  "dev:web": "npm run dev --prefix web"
  // 2) descomente abaixo:
  // webServer: {
  //   command: "npm run dev:web",
  //   url: "http://localhost:3000",
  //   reuseExistingServer: true,
  //   timeout: 120000
  // },
});
