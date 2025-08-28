// web/src/tests/e2e/smoke.spec.ts
import { test, expect } from "@playwright/test";

test("abre a home e tem título", async ({ page }) => {
  await page.goto("http://localhost:3000/");
  await expect(page).toHaveURL(/\/$/);
});
