import { expect, test } from "@playwright/test";

test("admin header is displayed when authenticated", async ({ page }) => {
  await page.goto("/races");
  await expect(page.getByText("Vous êtes connecté en tant qu'administrateur.")).toBeVisible();
});
