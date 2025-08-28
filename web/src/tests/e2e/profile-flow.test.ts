// tests/e2e/profile-flow.test.ts
import { test, expect } from "@playwright/test";

test("usuário é redirecionado ao login se não autenticado", async ({ page }) => {
  await page.goto("/conta/perfil");
  await expect(page).toHaveURL(/\/login/);
});

test("usuário logado consegue atualizar perfil", async ({ page }) => {
  await page.goto("/login");
  await page.fill("input[name=email]", "teste@email.com");
  await page.fill("input[name=password]", "123456");
  await page.click("button[type=submit]");

  await page.goto("/conta/perfil");
  await page.fill("input[label=Nome]", "Nome Teste");
  await page.click("button[type=submit]");

  await expect(page.getByText("Dados salvos com sucesso.")).toBeVisible();
});
