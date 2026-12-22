import { expect } from "@playwright/test";
import { test } from "../../../helpers/adminData";
import { expectErrorToast, expectSuccessToast } from "../../../helpers/toast";

test("creating a race opens its details with the submitted settings", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();

  await page.goto("/admin/races");
  await page.getByRole("main").getByRole("link", { name: "Créer" }).click();

  await expect(page).toHaveURL("/admin/races/create");
  await page.getByLabel(/^Édition/).selectOption({ label: edition.name });
  await page.getByLabel("Nom", { exact: true }).fill("Course E2E");
  await page.getByLabel("Distance avant premier passage (m)").fill("123.4");
  await page.getByLabel("Distance du tour (m)").fill("1050.5");
  await page.getByLabel("Date de départ").fill("2030-04-06");
  await page.getByLabel("Heure de départ").fill("09:30:15");
  await page.getByLabel("Heures", { exact: true }).fill("05");
  await page.getByLabel("Minutes").fill("45");
  await page.getByLabel("Secondes").fill("30");
  await page.getByLabel("Visible publiquement").check();
  await page.getByLabel("Arrêt immédiat").check();
  await page.getByRole("button", { name: "Enregistrer" }).click();

  await expectSuccessToast(page, "Course créée.");
  await expect(page).toHaveURL(/\/admin\/races\/\d+$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Détails de la course Course E2E");

  await page.reload();
  await expect(page.getByLabel(/^Édition/)).toHaveValue(edition.id.toString());
  await expect(page.getByLabel("Nom", { exact: true })).toHaveValue("Course E2E");
  await expect(page.getByLabel("Distance avant premier passage (m)")).toHaveValue("123.400");
  await expect(page.getByLabel("Distance du tour (m)")).toHaveValue("1050.500");
  await expect(page.getByLabel("Date de départ")).toHaveValue("2030-04-06");
  await expect(page.getByLabel("Heure de départ")).toHaveValue("09:30:15");
  await expect(page.getByLabel("Heures", { exact: true })).toHaveValue("05");
  await expect(page.getByLabel("Minutes")).toHaveValue("45");
  await expect(page.getByLabel("Secondes")).toHaveValue("30");
  await expect(page.getByLabel("Visible publiquement")).toBeChecked();
  await expect(page.getByLabel("Arrêt immédiat")).toBeChecked();
  await expect(page.getByLabel("Classement simplifié")).not.toBeChecked();
  await expect(page.getByText("Aucun coureur ne participe à cette course.")).toBeVisible();
});

test("settings of an existing race can be copied when creating a race", async ({ page }) => {
  await page.goto("/admin/races/create");
  await expect(page.getByLabel(/^Édition/)).toHaveValue("8");

  await page
    .getByLabel("Copier les paramètres d'une course existante")
    .selectOption({ label: "6 heures - 2023 - 5ème édition" });

  await expect(page.getByLabel(/^Édition/)).toHaveValue("5");
  await expect(page.getByLabel("Nom", { exact: true })).toHaveValue("6 heures");
  await expect(page.getByLabel("Distance avant premier passage (m)")).toHaveValue("0.000");
  await expect(page.getByLabel("Distance du tour (m)")).toHaveValue("1058.000");
  await expect(page.getByLabel("Date de départ")).toHaveValue("2023-04-01");
  await expect(page.getByLabel("Heure de départ")).toHaveValue("08:00:00");
  await expect(page.getByLabel("Heures", { exact: true })).toHaveValue("06");
});

test("a race can't be created with a name already used in the same edition", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id);

  await page.goto("/admin/races/create");
  await page.getByLabel(/^Édition/).selectOption({ label: edition.name });
  await page.getByLabel("Nom", { exact: true }).fill(race.name);
  await page.getByRole("button", { name: "Enregistrer" }).click();

  await expectErrorToast(page, "Une erreur est survenue lors de la création de la course.");
  await expect(page).toHaveURL("/admin/races/create");
});

test("editing a race is persisted", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const otherEdition = await adminData.createEdition(adminData.uniqueName("Other"));
  const race = await adminData.createRace(edition.id);
  const saveButton = page.getByRole("button", { name: "Enregistrer" });

  await page.goto(`/admin/races/${race.id}`);
  await expect(page.getByLabel("Nom", { exact: true })).toHaveValue(race.name);
  await expect(saveButton).toBeDisabled();

  await page.getByLabel(/^Édition/).selectOption({ label: otherEdition.name });
  await page.getByLabel("Nom", { exact: true }).fill("Course renommée");
  await page.getByLabel("Distance du tour (m)").fill("1200");
  await page.getByLabel("Heures", { exact: true }).fill("12");
  await page.getByLabel("Classement simplifié").check();
  await saveButton.click();

  await expectSuccessToast(page, "Course enregistrée.");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Détails de la course Course renommée");
  await expect(saveButton).toBeDisabled();

  await page.goto(`/admin/editions/${otherEdition.id}`);
  const raceLink = page.locator(`main a[href="/admin/races/${race.id}"]`);
  await expect(raceLink).toContainText("Course renommée");
  await expect(raceLink).toContainText("12:00:00");

  await raceLink.click();
  await expect(page.getByLabel("Distance du tour (m)")).toHaveValue("1200.000");
  await expect(page.getByLabel("Classement simplifié")).toBeChecked();
});

test("deleting a race requires a confirmation and makes its edition deletable", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id);
  const deleteButton = page.getByRole("button", { name: "Supprimer la course" });
  const deleteEditionButton = page.getByRole("button", { name: "Supprimer l'édition" });

  await page.goto(`/admin/editions/${edition.id}`);
  await expect(deleteEditionButton).toBeDisabled();
  await page.locator(`main a[href="/admin/races/${race.id}"]`).click();

  const dialogMessages: string[] = [];
  page.once("dialog", (dialog) => {
    dialogMessages.push(dialog.message());
    void dialog.dismiss();
  });
  await deleteButton.click();
  expect(dialogMessages).toEqual(["Êtes-vous sûr de vouloir supprimer cette course ?"]);

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Détails de la course ${race.name}`);

  page.once("dialog", (dialog) => {
    void dialog.accept();
  });
  await deleteButton.click();

  await expectSuccessToast(page, "Course supprimée.");
  await expect(page).toHaveURL("/admin/races");

  await page.goto(`/admin/editions/${edition.id}`);
  await expect(deleteEditionButton).toBeEnabled();
});
