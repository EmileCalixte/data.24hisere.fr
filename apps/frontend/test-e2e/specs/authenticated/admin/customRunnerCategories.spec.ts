import { expect, test } from "@playwright/test";
import { E2E_PREFIX } from "../../../helpers/adminData";
import { expectErrorToast } from "../../../helpers/toast";

test("custom categories list displays categories with their runner count", async ({ page }) => {
  await page.goto("/admin/custom-runner-categories");

  const categoryRows = page
    .getByRole("main")
    .getByRole("row")
    .filter({ has: page.getByRole("cell"), hasNotText: E2E_PREFIX });

  await expect(categoryRows).toHaveCount(1);
  await expect(categoryRows.first().getByRole("cell")).toHaveText(["HD – Handisport", "1"]);
});

test("clicking a custom category opens its details", async ({ page }) => {
  await page.goto("/admin/custom-runner-categories");

  await page.getByRole("link", { name: "HD – Handisport" }).click();

  await expect(page).toHaveURL("/admin/custom-runner-categories/1");
  await expect(page).toHaveTitle(/^Détails de la catégorie personnalisée Handisport - /);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Détails de la catégorie personnalisée Handisport");
});

test("custom category details display the category form and its runners", async ({ page }) => {
  await page.goto("/admin/custom-runner-categories/1");

  await expect(page.getByLabel("Code")).toHaveValue("HD");
  await expect(page.getByLabel("Nom")).toHaveValue("Handisport");
  await expect(page.getByRole("button", { name: "Enregistrer" })).toBeDisabled();

  const runnerRows = page
    .getByRole("main")
    .getByRole("row")
    .filter({ has: page.getByRole("cell") });

  await expect(runnerRows).toHaveCount(1);
  await expect(runnerRows.first().getByRole("cell")).toHaveText([
    "Gondebaud GARCIA",
    "24 heures (2025 - 7ème édition)",
    "Détails",
  ]);
});

test("custom category assigned to runners cannot be deleted", async ({ page }) => {
  await page.goto("/admin/custom-runner-categories/1");

  await expect(
    page.getByText("La catégorie ne peut pas être supprimée tant qu'elle est assignée à des coureurs."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Supprimer la catégorie" })).toBeDisabled();
});

test("clicking a custom category runner opens the participation details", async ({ page }) => {
  await page.goto("/admin/custom-runner-categories/1");

  await page.getByRole("row").filter({ hasText: "Gondebaud GARCIA" }).getByRole("link", { name: "Détails" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Détails de la participation de Gondebaud Garcia à la course 24 heures",
  );
  await expect(page.getByLabel("Catégorie personnalisée").locator("option:checked")).toHaveText("HD – Handisport");
});

test("unknown custom category redirects to the custom categories list", async ({ page }) => {
  await page.goto("/admin/custom-runner-categories/999999");

  await expect(page).toHaveURL("/admin/custom-runner-categories");
  await expectErrorToast(page, "Cette catégorie de coureurs personnalisée n'existe pas.");
});
