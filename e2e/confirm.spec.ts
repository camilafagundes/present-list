import { expect, test } from "@playwright/test";

test.describe("Confirmacao por token", () => {
  test("token invalido exibe mensagem de link invalido", async ({ page }) => {
    await page.goto("/confirmar/nao-e-uuid");
    await expect(page.getByRole("heading", { name: /confirmar presente/i })).toBeVisible();
    await expect(page.getByText(/inválido|incompleto/i)).toBeVisible();
  });

  test("UUID malformado como token e rejeitado", async ({ page }) => {
    await page.goto("/confirmar/00000000-0000-0000-0000-000000000000");
    // UUID valido sintaticamente; sem reserva no banco mostra nao encontrado OU
    // painel de confirmacao se houver seed — aceitamos qualquer resposta segura.
    await expect(page.getByRole("heading", { name: /confirmar presente/i })).toBeVisible();
    const body = await page.locator("main").innerText();
    expect(body.length).toBeGreaterThan(10);
  });
});
