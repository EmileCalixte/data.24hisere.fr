import { expect, type Page, test } from "@playwright/test";
import { E2E_PREFIX } from "../../../helpers/adminData";
import { expectErrorToast } from "../../../helpers/toast";

function getRaceRow(page: Page, raceName: string, editionName: string): ReturnType<Page["getByRole"]> {
  return page
    .getByRole("row")
    .filter({ has: page.getByRole("link", { name: raceName, exact: true }) })
    .filter({ has: page.getByRole("link", { name: editionName, exact: true }) });
}

test("races list displays all races with their settings", async ({ page }) => {
  await page.goto("/admin/races");

  await expect(page.getByRole("main").getByRole("row").filter({ hasNotText: E2E_PREFIX })).toHaveCount(23);

  await expect(getRaceRow(page, "6 heures", "2023 - 5ème édition").getByRole("cell")).toHaveText([
    "6 heures",
    "2023 - 5ème édition",
    "22",
    "Oui",
    "Non",
    "Non",
    "01/04/2023, 08:00:00",
    "06:00:00",
    "1058 m",
  ]);

  await expect(
    getRaceRow(page, "24 heures open", "2026 - 8ème édition (Championnats de France)").getByRole("cell"),
  ).toHaveText([
    "24 heures open",
    "2026 - 8ème édition (Championnats de France)",
    "125",
    "Oui",
    "Non",
    "Oui",
    "11/04/2026, 08:00:00",
    "24:00:00",
    "1079.23 m (dist. initiale 710.84 m)",
  ]);
});

test("clicking a race opens its details", async ({ page }) => {
  await page.goto("/admin/races");

  await getRaceRow(page, "6 heures", "2023 - 5ème édition").getByRole("link", { name: "6 heures" }).click();

  await expect(page).toHaveURL("/admin/races/11");
  await expect(page).toHaveTitle(/^Détails de la course 6 heures - /);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Détails de la course 6 heures");
});

test("clicking an edition in the races list opens its details", async ({ page }) => {
  await page.goto("/admin/races");

  await getRaceRow(page, "6 heures", "2023 - 5ème édition").getByRole("link", { name: "2023 - 5ème édition" }).click();

  await expect(page).toHaveURL("/admin/editions/5");
});

test("race details display the race form", async ({ page }) => {
  await page.goto("/admin/races/11");

  await expect(page.getByLabel("Édition")).toHaveValue("5");
  await expect(page.getByLabel("Nom", { exact: true })).toHaveValue("6 heures");
  await expect(page.getByLabel("Distance avant premier passage (m)")).toHaveValue("0.000");
  await expect(page.getByLabel("Distance du tour (m)")).toHaveValue("1058.000");
  await expect(page.getByLabel("Date de départ")).toHaveValue("2023-04-01");
  await expect(page.getByLabel("Heure de départ")).toHaveValue("08:00:00");
  await expect(page.getByLabel("Heures")).toHaveValue("06");
  await expect(page.getByLabel("Minutes")).toHaveValue("00");
  await expect(page.getByLabel("Secondes")).toHaveValue("00");
  await expect(page.getByLabel("Visible publiquement")).toBeChecked();
  await expect(page.getByLabel("Arrêt immédiat")).not.toBeChecked();
  await expect(page.getByLabel("Classement simplifié")).not.toBeChecked();
  await expect(page.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
});

test("race details display the participants", async ({ page }) => {
  await page.goto("/admin/races/11");

  const participantRows = page
    .getByRole("main")
    .getByRole("row")
    .filter({ has: page.getByRole("cell") });

  await expect(participantRows).toHaveCount(22);
  await expect(participantRows.first().getByRole("cell")).toHaveText([
    "601",
    "Yvonne Lopez",
    "1128562",
    "M4 - Masters 4",
    "Non",
    "Oui",
    "Détails",
  ]);
});

test("clicking a participant opens the participation details", async ({ page }) => {
  await page.goto("/admin/races/11");

  await page
    .getByRole("row")
    .filter({ hasText: "Yvonne Lopez" })
    .getByRole("link", { name: "Détails", exact: true })
    .click();

  await expect(page).toHaveURL(/^.*\/admin\/races\/11\/runners\/\d+$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Détails de la participation de Yvonne Lopez à la course 6 heures",
  );
});

test("race with runners cannot be deleted", async ({ page }) => {
  await page.goto("/admin/races/11");

  await expect(
    page.getByText("La course ne peut pas être supprimée tant qu'elle contient des coureurs."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Supprimer la course" })).toBeDisabled();
});

test("race breadcrumbs link to its edition", async ({ page }) => {
  await page.goto("/admin/races/11");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Détails de la course 6 heures");

  await page.getByRole("main").getByRole("link", { name: "2023 - 5ème édition", exact: true }).click();

  await expect(page).toHaveURL("/admin/editions/5");
});

test("unknown race redirects to the races list", async ({ page }) => {
  await page.goto("/admin/races/999999");

  await expect(page).toHaveURL("/admin/races");
  await expectErrorToast(page, "Cette course n'existe pas.");
});
