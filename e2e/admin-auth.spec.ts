import { expect, test } from "@playwright/test";

test.describe("Autenticacao administrativa", () => {
  test("acesso a /admin sem sessao redireciona para login", async ({ page }) => {
    await page.goto("/admin");
    await page.waitForURL(/\/admin\/login/, { timeout: 15_000 });
    await expect(page.getByText(/acesso administrativo/i)).toBeVisible();
  });

  test("acesso a /admin/reservas sem sessao redireciona para login", async ({
    page,
  }) => {
    await page.goto("/admin/reservas");
    await page.waitForURL(/\/admin\/login/, { timeout: 15_000 });
  });

  test("pagina de login exibe formulario de e-mail e senha", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.getByLabel("E-mail")).toBeVisible();
    await expect(page.getByLabel("Senha")).toBeVisible();
    await expect(page.getByRole("button", { name: /entrar/i })).toBeVisible();
  });
});
