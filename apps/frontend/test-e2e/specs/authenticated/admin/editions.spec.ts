import { expect, test } from "@playwright/test";
import { E2E_PREFIX } from "../../../helpers/adminData";
import { expectErrorToast } from "../../../helpers/toast";

test("editions list displays all editions in order with their race and runner counts", async ({ page }) => {
  await page.goto("/admin/editions");

  const editionLinks = page
    .locator('main a[href^="/admin/editions/"]:not([href$="/create"])')
    .filter({ hasNotText: E2E_PREFIX });

  await expect(editionLinks).toHaveCount(9);
  await expect(editionLinks.first()).toContainText("2026 - 8ème édition (Championnats de France)");
  await expect(editionLinks.last()).toContainText("2017 - 1ère édition");

  const edition5Link = page.locator('[href="/admin/editions/5"]');

  await expect(edition5Link).toContainText("2023 - 5ème édition");
  await expect(edition5Link.getByText("4", { exact: true })).toBeVisible();
  await expect(edition5Link.getByText("94", { exact: true })).toBeVisible();

  await expect(page.locator('[href="/admin/editions/9"]')).toContainText("Private edition");
});

test("clicking an edition opens its details", async ({ page }) => {
  await page.goto("/admin/editions");

  await page.locator('[href="/admin/editions/5"]').click();

  await expect(page).toHaveURL("/admin/editions/5");
  await expect(page).toHaveTitle(/^Détails de l'édition 2023 - 5ème édition - /);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Détails de l'édition 2023 - 5ème édition");
});

test("edition details display the edition form and its races", async ({ page }) => {
  await page.goto("/admin/editions/5");

  await expect(page.getByLabel("Nom")).toHaveValue("2023 - 5ème édition");
  await expect(page.getByLabel("Visible publiquement")).toBeChecked();
  await expect(page.getByRole("button", { name: "Enregistrer" })).toBeDisabled();

  const raceLinks = page.getByRole("main").locator('[href^="/admin/races/"]');

  await expect(raceLinks).toHaveCount(4);
  await expect(raceLinks.nth(0)).toContainText("24 heures");
  await expect(raceLinks.nth(0)).toHaveAttribute("href", "/admin/races/9");
  await expect(raceLinks.nth(2)).toContainText("6 heures");
  await expect(raceLinks.nth(2)).toContainText("06:00:00");
  await expect(raceLinks.nth(3)).toHaveAttribute("href", "/admin/races/12");
});

test("edition with races cannot be deleted", async ({ page }) => {
  await page.goto("/admin/editions/5");

  await expect(page.getByText("L'édition ne peut pas être supprimée tant qu'elle contient des courses.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Supprimer l'édition" })).toBeDisabled();
});

test("private edition details", async ({ page }) => {
  await page.goto("/admin/editions/9");

  await expect(page.getByLabel("Nom")).toHaveValue("Private edition");
  await expect(page.getByLabel("Visible publiquement")).not.toBeChecked();
  await expect(page.getByRole("main").locator('[href^="/admin/races/"]')).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Supprimer l'édition" })).toBeEnabled();
});

test("edition breadcrumbs link back to the editions list", async ({ page }) => {
  await page.goto("/admin/editions/5");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Détails de l'édition 2023 - 5ème édition");

  await page.getByRole("main").getByRole("link", { name: "Éditions", exact: true }).click();

  await expect(page).toHaveURL("/admin/editions");
});

test("unknown edition redirects to the editions list", async ({ page }) => {
  await page.goto("/admin/editions/999999");

  await expect(page).toHaveURL("/admin/editions");
  await expectErrorToast(page, "Cette édition n'existe pas.");
});
