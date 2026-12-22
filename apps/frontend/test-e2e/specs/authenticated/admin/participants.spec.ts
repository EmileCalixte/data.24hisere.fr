import { expect, test } from "@playwright/test";
import { expectErrorToast } from "../../../helpers/toast";

test("participation details display the participant form", async ({ page }) => {
  await page.goto("/admin/races/22/runners/79");

  await expect(page).toHaveTitle(/^Détails de la participation de Céline Dumont - /);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Détails de la participation de Céline Dumont à la course 24 heures open",
  );

  await expect(page.getByLabel("Numéro de dossard")).toHaveValue("568");
  await expect(page.getByLabel("Catégorie personnalisée").locator("option:checked")).toHaveText("Aucune");
  await expect(page.getByLabel("Arrêté")).not.toBeChecked();
  await expect(page.getByLabel("Distance après dernier passage (m)")).toHaveValue("334.500");
  await expect(page.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
});

test("participation details display the passages", async ({ page }) => {
  await page.goto("/admin/races/22/runners/79");

  await expect(page.getByText("124 passages", { exact: true })).toBeVisible();

  const passageRows = page
    .getByRole("main")
    .getByRole("row")
    .filter({ has: page.getByRole("cell") });

  await expect(passageRows).toHaveCount(124);
  await expect(passageRows.first().getByRole("cell").nth(2)).toHaveText("11/04/2026, 08:07:07");
  await expect(passageRows.first().getByRole("cell").nth(3)).toHaveText("00:07:07");
  await expect(passageRows.first().getByRole("button", { name: "Masquer" })).toBeVisible();
  await expect(passageRows.first().getByRole("button", { name: "Modifier" })).toBeVisible();
  await expect(passageRows.first().getByRole("button", { name: "Supprimer" })).toBeVisible();
});

test("participation title links to the runner and the race", async ({ page }) => {
  await page.goto("/admin/races/22/runners/79");

  const title = page.getByRole("heading", { level: 1 });

  await expect(title.getByRole("link", { name: "Céline Dumont" })).toHaveAttribute("href", "/admin/runners/79");
  await expect(title.getByRole("link", { name: "24 heures open" })).toHaveAttribute("href", "/admin/races/22");
});

test("participation breadcrumbs link to the edition and the race", async ({ page }) => {
  await page.goto("/admin/races/22/runners/79");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Détails de la participation/);

  await page
    .getByRole("main")
    .getByRole("link", { name: "2026 - 8ème édition (Championnats de France)", exact: true })
    .click();

  await expect(page).toHaveURL("/admin/editions/8");
});

test("runner not participating in the race redirects to the race", async ({ page }) => {
  await page.goto("/admin/races/11/runners/79");

  await expect(page).toHaveURL("/admin/races/11");
});

test("participation in an unknown race redirects to the admin home", async ({ page }) => {
  await page.goto("/admin/races/999999/runners/79");

  await expect(page).toHaveURL("/admin/editions");
  await expectErrorToast(page, "Cette course n'existe pas.");
});
