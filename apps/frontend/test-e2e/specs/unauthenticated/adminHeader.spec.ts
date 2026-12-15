import { expect, test } from "@playwright/test";

test("admin header is not displayed when not authenticated", async ({ page }) => {
  await page.goto("/races");
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(page.getByText("Vous êtes connecté en tant qu'administrateur.")).toHaveCount(0);
});
