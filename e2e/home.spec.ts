import { expect, test } from "@playwright/test";

test("a pagina inicial carrega", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).toBeVisible();
});
