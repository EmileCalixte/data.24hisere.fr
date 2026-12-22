import { expect } from "@playwright/test";
import { test } from "../../../helpers/adminData";
import { answerNextConfirm } from "../../../helpers/dialog";
import { expectSuccessToast } from "../../../helpers/toast";

test("adding a runner to a race opens the participation details", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id);
  const runner = await adminData.createRunner();
  const category = await adminData.createCustomCategory();
  const categoryLabel = `${category.code} – ${category.name}`;

  await page.goto(`/admin/races/${race.id}`);
  await page.getByRole("main").getByRole("link", { name: "Ajouter" }).click();

  await expect(page).toHaveURL(`/admin/races/${race.id}/add-runner`);
  await expect(page.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
  await page.getByLabel(/^Coureur/).selectOption(runner.id.toString());
  await page.getByLabel("Numéro de dossard").fill("42");
  await page.getByLabel("Catégorie personnalisée").selectOption({ label: categoryLabel });
  await page.getByLabel("Arrêté").check();
  await page.getByLabel("Distance après dernier passage (m)").fill("12.5");
  await page.getByRole("button", { name: "Enregistrer" }).click();

  await expectSuccessToast(page, "Participant créé.");
  await expect(page).toHaveURL(`/admin/races/${race.id}/runners/${runner.id}`);

  await page.reload();
  await expect(page.getByLabel("Numéro de dossard")).toHaveValue("42");
  await expect(page.getByLabel("Catégorie personnalisée").locator("option:checked")).toHaveText(categoryLabel);
  await expect(page.getByLabel("Arrêté")).toBeChecked();
  await expect(page.getByLabel("Distance après dernier passage (m)")).toHaveValue("12.500");
  await expect(page.getByText("Aucun passage")).toBeVisible();
});

test("several runners can be added to a race in a row", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id);
  const firstRunner = await adminData.createRunner({ firstname: "Alix" });
  const secondRunner = await adminData.createRunner({ firstname: "Camille" });
  const runnerSelect = page.getByLabel(/^Coureur/);
  const bibNumberInput = page.getByLabel("Numéro de dossard");
  const saveButton = page.getByRole("button", { name: "Enregistrer" });

  await page.goto(`/admin/races/${race.id}/add-runner`);
  await page.getByLabel(/^Rediriger vers les détails de la participation/).uncheck();
  await runnerSelect.selectOption(firstRunner.id.toString());
  await bibNumberInput.fill("10");
  await saveButton.click();

  await expectSuccessToast(page, "Participant créé.");
  await expect(page).toHaveURL(`/admin/races/${race.id}/add-runner`);
  await expect(bibNumberInput).toHaveValue("11");

  const firstRunnerOption = runnerSelect.locator(`option[value="${firstRunner.id}"]`);
  await expect(firstRunnerOption).toContainText("(déjà participant)");
  await expect(firstRunnerOption).toBeDisabled();

  // The bib number of the first runner is not available anymore
  await runnerSelect.selectOption(secondRunner.id.toString());
  await expect(saveButton).toBeEnabled();
  await bibNumberInput.fill("10");
  await expect(saveButton).toBeDisabled();

  await bibNumberInput.fill("12");
  await saveButton.click();
  await expect(bibNumberInput).toHaveValue("13");

  await page.goto(`/admin/races/${race.id}`);
  const participantRows = page.getByRole("main").locator("tbody tr");
  await expect(participantRows).toHaveCount(2);
  await expect(participantRows.nth(0)).toContainText("Alix");
  await expect(participantRows.nth(0).getByRole("cell").first()).toHaveText("10");
  await expect(participantRows.nth(1)).toContainText("Camille");
  await expect(participantRows.nth(1).getByRole("cell").first()).toHaveText("12");
});

test("editing a participation is persisted", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id);
  const runner = await adminData.createRunner();
  const otherRunner = await adminData.createRunner({ firstname: "Alix" });
  await adminData.addParticipant(race.id, runner.id, 1);
  await adminData.addParticipant(race.id, otherRunner.id, 2);
  const bibNumberInput = page.getByLabel("Numéro de dossard");
  const saveButton = page.getByRole("button", { name: "Enregistrer" });

  await page.goto(`/admin/races/${race.id}/runners/${runner.id}`);
  await expect(bibNumberInput).toHaveValue("1");
  await expect(saveButton).toBeDisabled();

  // Not disabled because there is no change: "Arrêté" is checked
  await page.getByLabel("Arrêté").check();
  await expect(saveButton).toBeEnabled();
  await bibNumberInput.fill("2");
  await expect(saveButton).toBeDisabled();

  await bibNumberInput.fill("3");
  await page.getByLabel("Distance après dernier passage (m)").fill("250");
  await saveButton.click();
  await expectSuccessToast(page, "Participant enregistré.");

  await page.reload();
  await expect(bibNumberInput).toHaveValue("3");
  await expect(page.getByLabel("Arrêté")).toBeChecked();
  await expect(page.getByLabel("Distance après dernier passage (m)")).toHaveValue("250.000");
});

test("final distances can be edited from the race details", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id);
  const runner = await adminData.createRunner();
  await adminData.addParticipant(race.id, runner.id, 1);

  await page.goto(`/admin/races/${race.id}`);
  await page.getByRole("button", { name: "Modifier les distances finales" }).click();

  const distanceInput = page.getByLabel("Distance après dernier passage (m)");
  await distanceInput.fill("321.5");
  await distanceInput.press("Enter");
  await expectSuccessToast(page, "Participant enregistré.");

  await page.getByRole("button", { name: "Terminer" }).click();
  await expect(distanceInput).toHaveCount(0);

  await page.goto(`/admin/races/${race.id}/runners/${runner.id}`);
  await expect(distanceInput).toHaveValue("321.500");
});

test("removing a runner from a race requires a confirmation and keeps the runner", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id);
  const runner = await adminData.createRunner();
  await adminData.addParticipant(race.id, runner.id, 1);
  await adminData.createPassage(race, runner.id, 600);
  const deleteButton = page.getByRole("button", { name: "Supprimer le participant" });

  await page.goto(`/admin/races/${race.id}/runners/${runner.id}`);

  const dismissPromise = answerNextConfirm(page, "dismiss");
  await deleteButton.click();
  expect(await dismissPromise).toBe("Êtes-vous sûr de vouloir supprimer ce participant et ses passages ?");

  await page.reload();
  await expect(page.getByText("1 passage", { exact: true })).toBeVisible();

  const acceptPromise = answerNextConfirm(page, "accept");
  await deleteButton.click();
  await acceptPromise;

  await expectSuccessToast(page, "Participant supprimé.");
  await expect(page).toHaveURL(`/admin/races/${race.id}`);
  await expect(page.getByText("Aucun coureur ne participe à cette course.")).toBeVisible();

  await page.goto(`/admin/runners/${runner.id}`);
  await expect(page.getByLabel("Nom de famille")).toHaveValue(runner.lastname);
});
