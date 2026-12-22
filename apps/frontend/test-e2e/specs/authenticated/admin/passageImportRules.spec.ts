import { expect, test } from "@playwright/test";
import { E2E_PREFIX } from "../../../helpers/adminData";
import { expectErrorToast } from "../../../helpers/toast";

test("passage import rules list displays rules with their status and races", async ({ page }) => {
  await page.goto("/admin/passage-import-rules");

  const ruleLinks = page
    .locator('main a[href^="/admin/passage-import-rules/"]:not([href$="/create"])')
    .filter({ hasNotText: E2E_PREFIX });

  await expect(ruleLinks).toHaveCount(1);
  await expect(ruleLinks.first()).toHaveAttribute("href", "/admin/passage-import-rules/1");
  await expect(ruleLinks.first()).toContainText("http://example.com/dag.txt");
  await expect(ruleLinks.first()).toContainText("Inactive");
  await expect(ruleLinks.first()).toContainText("24 heures - 12 heures - 6 heures - 3 heures");
});

test("clicking a passage import rule opens its details", async ({ page }) => {
  await page.goto("/admin/passage-import-rules");

  await page.locator('[href="/admin/passage-import-rules/1"]').click();

  await expect(page).toHaveURL("/admin/passage-import-rules/1");
  await expect(page).toHaveTitle(/^Détails de la règle d'import de passages - /);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Détails de la règle d'import de passages");
});

test("passage import rule details display the rule form and its races", async ({ page }) => {
  await page.goto("/admin/passage-import-rules/1");

  await expect(page.getByLabel("URL du fichier DAG")).toHaveValue("http://example.com/dag.txt");
  await expect(page.getByLabel("Active")).not.toBeChecked();
  await expect(page.getByRole("button", { name: "Enregistrer" })).toBeDisabled();

  for (const raceName of ["24 heures", "12 heures", "6 heures", "3 heures"]) {
    await expect(page.getByText(`2025 - 7ème édition – ${raceName}`, { exact: true })).toBeVisible();
  }

  // Races already linked to the rule can't be added again
  const addRaceSelect = page.getByLabel("Ajouter une course");

  await expect(addRaceSelect.getByRole("option", { name: "2023 - 5ème édition – 6 heures" })).toHaveCount(1);
  await expect(addRaceSelect.getByRole("option", { name: "2025 - 7ème édition – 6 heures" })).toHaveCount(0);
});

test("unknown passage import rule redirects to the rules list", async ({ page }) => {
  await page.goto("/admin/passage-import-rules/999999");

  await expect(page).toHaveURL("/admin/passage-import-rules");
  await expectErrorToast(page, "Cette règle d'import de passages n'existe pas.");
});
