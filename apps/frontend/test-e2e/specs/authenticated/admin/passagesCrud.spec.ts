import { expect, type Locator, type Page } from "@playwright/test";
import { test } from "../../../helpers/adminData";
import { answerNextConfirm } from "../../../helpers/dialog";
import { expectSuccessToast } from "../../../helpers/toast";

function getPassageRow(page: Page, raceTime: string): Locator {
  return page.getByRole("row").filter({ has: page.getByRole("cell", { name: raceTime, exact: true }) });
}

test("a passage can be added manually", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id);
  const runner = await adminData.createRunner();
  await adminData.addParticipant(race.id, runner.id, 1);
  const dialog = page.getByRole("dialog");

  await page.goto(`/admin/races/${race.id}/runners/${runner.id}`);
  await page.getByRole("button", { name: "Ajouter manuellement" }).click();
  await expect(dialog.getByRole("heading", { name: "Ajouter un passage" })).toBeVisible();

  await dialog.getByLabel("Heures", { exact: true }).fill("01");
  await dialog.getByLabel("Minutes").fill("12");
  await dialog.getByLabel("Secondes").fill("34");
  await dialog.getByLabel("Commentaire (optionnel)").fill("Puce non détectée");
  await dialog.getByRole("button", { name: "Enregistrer" }).click();

  await expectSuccessToast(page, "Passage créé.");
  await expect(dialog).toHaveCount(0);

  await page.reload();
  await expect(page.getByText("1 passage", { exact: true })).toBeVisible();
  await expect(getPassageRow(page, "01:12:34")).toContainText("Manuel");
  await expect(getPassageRow(page, "01:12:34")).toContainText("Puce non détectée");
});

test("editing a passage is persisted", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id);
  const runner = await adminData.createRunner();
  await adminData.addParticipant(race.id, runner.id, 1);
  await adminData.createPassage(race, runner.id, 600, "Avant");
  const dialog = page.getByRole("dialog");

  await page.goto(`/admin/races/${race.id}/runners/${runner.id}`);
  await getPassageRow(page, "00:10:00").getByRole("button", { name: "Modifier" }).click();

  await expect(dialog.getByRole("heading", { name: /^Modification du passage #\d+$/ })).toBeVisible();
  await expect(dialog.getByLabel("Minutes")).toHaveValue("10");
  await expect(dialog.getByLabel("Commentaire (optionnel)")).toHaveValue("Avant");
  await expect(dialog.getByRole("button", { name: "Enregistrer" })).toBeDisabled();

  // Cancelling does not save anything
  await dialog.getByLabel("Commentaire (optionnel)").fill("Annulé");
  await dialog.getByRole("button", { name: "Annuler" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(getPassageRow(page, "00:10:00")).toContainText("Avant");

  await getPassageRow(page, "00:10:00").getByRole("button", { name: "Modifier" }).click();
  await dialog.getByLabel("Minutes").fill("15");
  await dialog.getByLabel("Commentaire (optionnel)").fill("Après");
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expectSuccessToast(page, "Passage enregistré.");

  await page.reload();
  await expect(getPassageRow(page, "00:15:00")).toContainText("Après");
  await expect(getPassageRow(page, "00:10:00")).toHaveCount(0);
});

test("a passage can be hidden and shown again", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id);
  const runner = await adminData.createRunner();
  await adminData.addParticipant(race.id, runner.id, 1);
  await adminData.createPassage(race, runner.id, 600);
  await adminData.createPassage(race, runner.id, 1200);
  const passageRow = getPassageRow(page, "00:20:00");

  await page.goto(`/admin/races/${race.id}/runners/${runner.id}`);
  await expect(page.getByText("2 passages", { exact: true })).toBeVisible();

  const hidePromise = answerNextConfirm(page, "accept");
  await passageRow.getByRole("button", { name: "Masquer" }).click();
  expect(await hidePromise).toMatch(/^Êtes vous sûr de vouloir masquer le passage n°\d+/);
  await expect(page.getByText("2 passages, dont 1 masqué", { exact: true })).toBeVisible();

  const showPromise = answerNextConfirm(page, "accept");
  await passageRow.getByRole("button", { name: "Ne plus masquer" }).click();
  expect(await showPromise).toMatch(/^Êtes vous sûr de vouloir rendre public le passage n°\d+/);
  await expect(page.getByText("2 passages", { exact: true })).toBeVisible();
});

test("deleting a passage requires a confirmation", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id);
  const runner = await adminData.createRunner();
  await adminData.addParticipant(race.id, runner.id, 1);
  await adminData.createPassage(race, runner.id, 600);
  await adminData.createPassage(race, runner.id, 1200);
  const deleteButton = getPassageRow(page, "00:20:00").getByRole("button", { name: "Supprimer" });

  await page.goto(`/admin/races/${race.id}/runners/${runner.id}`);

  const dismissPromise = answerNextConfirm(page, "dismiss");
  await deleteButton.click();
  expect(await dismissPromise).toMatch(/^Êtes vous sûr de vouloir supprimer le passage n°\d+/);

  await page.reload();
  await expect(page.getByText("2 passages", { exact: true })).toBeVisible();

  const acceptPromise = answerNextConfirm(page, "accept");
  await deleteButton.click();
  await acceptPromise;

  await expectSuccessToast(page, "Passage supprimé.");
  await expect(page.getByText("1 passage", { exact: true })).toBeVisible();
  await expect(getPassageRow(page, "00:10:00")).toHaveCount(1);
});
