import { expect, test } from "@playwright/test";

test.describe("Catalogo publico", () => {
  test("pagina inicial carrega com busca e filtros", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("body")).toBeVisible();
    await expect(page.getByRole("search")).toBeVisible();
    await expect(page.getByLabel(/buscar/i)).toBeVisible();
    await expect(page.getByLabel(/categoria/i)).toBeVisible();
    await expect(page.getByLabel(/status/i)).toBeVisible();
    await expect(page.getByLabel(/ordenar/i)).toBeVisible();
  });

  test("busca atualiza a URL", async ({ page }) => {
    await page.goto("/");
    const search = page.getByLabel(/buscar/i);
    await search.fill("panelas");
    await expect(page).toHaveURL(/q=panelas/, { timeout: 10_000 });
  });

  test("filtro de status atualiza a URL", async ({ page }) => {
    await page.goto("/");
    await page.locator("#catalog-status").selectOption("available");
    await expect(page).toHaveURL(/status=available/, { timeout: 10_000 });
  });
});
