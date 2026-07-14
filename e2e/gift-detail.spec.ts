import { expect, test } from "@playwright/test";

test.describe("Detalhe de presente", () => {
  test("slug inexistente retorna pagina not-found ou erro amigavel", async ({
    page,
  }) => {
    const response = await page.goto("/presente/slug-que-nao-existe-xyz");
    expect(response?.status()).toBeLessThan(500);
    const main = page.locator("main");
    await expect(main).toBeVisible();
    const text = await main.innerText();
    expect(text).toMatch(/não encontrado|nao encontrado|indispon|erro|algo deu errado/i);
  });
});
