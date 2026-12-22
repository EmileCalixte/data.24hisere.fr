import { expect } from "@playwright/test";
import { test } from "../../../helpers/adminData";
import { answerNextConfirm } from "../../../helpers/dialog";
import { expectErrorToast, expectSuccessToast } from "../../../helpers/toast";

test("creating a passage import rule opens its details", async ({ page, adminData }) => {
  const url = adminData.uniqueDagUrl();

  await page.goto("/admin/passage-import-rules");
  await page.getByRole("main").getByRole("link", { name: "Créer" }).click();

  await expect(page).toHaveURL("/admin/passage-import-rules/create");
  await expect(page.getByLabel("Active")).not.toBeChecked();
  await page.getByLabel("URL du fichier DAG").fill(url);
  await page.getByRole("button", { name: "Enregistrer" }).click();

  await expectSuccessToast(page, "Règle créée.");
  await expect(page).toHaveURL(/\/admin\/passage-import-rules\/\d+$/);

  await page.reload();
  await expect(page.getByLabel("URL du fichier DAG")).toHaveValue(url);
  await expect(page.getByLabel("Active")).not.toBeChecked();
  await expect(page.getByText("Cette règle n'est liée à aucune course.")).toBeVisible();
});

test("a passage import rule cannot be created with an invalid URL", async ({ page }) => {
  await page.goto("/admin/passage-import-rules/create");
  await page.getByLabel("URL du fichier DAG").fill("E2E invalide");
  await page.getByRole("button", { name: "Enregistrer" }).click();

  await expectErrorToast(page, "Une erreur est survenue lors de la création de la règle d'import de passages.");
  await expect(page).toHaveURL("/admin/passage-import-rules/create");
});

test("editing a passage import rule is persisted", async ({ page, adminData }) => {
  const rule = await adminData.createImportRule();
  const newUrl = adminData.uniqueDagUrl("other-dag.txt");
  const saveButton = page.getByRole("button", { name: "Enregistrer" });

  await page.goto(`/admin/passage-import-rules/${rule.id}`);
  await expect(page.getByLabel("URL du fichier DAG")).toHaveValue(rule.url);
  await expect(saveButton).toBeDisabled();

  await page.getByLabel("URL du fichier DAG").fill(newUrl);
  await page.getByLabel("Active").check();
  await saveButton.click();
  await expectSuccessToast(page, "Règle enregistrée.");

  await page.reload();
  await expect(page.getByLabel("URL du fichier DAG")).toHaveValue(newUrl);
  await expect(page.getByLabel("Active")).toBeChecked();
  await expect(saveButton).toBeDisabled();
});

test("adding a race to an active passage import rule deactivates it", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id);
  const rule = await adminData.createImportRule([], true);
  const raceLabel = `${edition.name} – ${race.name}`;

  await page.goto(`/admin/passage-import-rules/${rule.id}`);
  await expect(page.getByLabel("Active")).toBeChecked();
  await expect(page.getByRole("button", { name: "OK" })).toBeDisabled();
  await page.getByLabel("Ajouter une course").selectOption({ label: raceLabel });

  const confirmPromise = answerNextConfirm(page, "accept");
  await page.getByRole("button", { name: "OK" }).click();
  expect(await confirmPromise).toBe(
    "Êtes-vous sûr de vouloir ajouter cette course à cette règle d'import de passages ?",
  );
  await expectSuccessToast(page, "La règle a été désactivée suite à l'ajout d'une course. Pensez à la réactiver !");

  await page.reload();
  await expect(page.getByRole("cell", { name: raceLabel, exact: true })).toBeVisible();
  await expect(page.getByLabel("Active")).not.toBeChecked();

  await page.goto("/admin/passage-import-rules");
  const ruleLink = page.locator(`[href="/admin/passage-import-rules/${rule.id}"]`);
  await expect(ruleLink).toContainText("Inactive");
  await expect(ruleLink).toContainText(race.name);
});

test("removing a race from a passage import rule requires a confirmation", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const keptRace = await adminData.createRace(edition.id, { name: "Course conservée" });
  const removedRace = await adminData.createRace(edition.id, { name: "Course retirée" });
  const rule = await adminData.createImportRule([keptRace.id, removedRace.id]);
  const removedRaceRow = page.getByRole("row").filter({ hasText: removedRace.name });
  const removeButton = page.getByRole("button", {
    name: `Retirer la course ${edition.name} – ${removedRace.name}`,
    exact: true,
  });

  await page.goto(`/admin/passage-import-rules/${rule.id}`);

  const dismissPromise = answerNextConfirm(page, "dismiss");
  // Next to the icon, the whole button must be clickable
  await removeButton.click({ position: { x: 3, y: 3 } });
  expect(await dismissPromise).toBe(
    "Êtes-vous sûr de vouloir supprimer cette course de cette règle d'import de passages ?",
  );
  await expect(removedRaceRow).toBeVisible();

  const acceptPromise = answerNextConfirm(page, "accept");
  await removeButton.press("Enter");
  await acceptPromise;
  await expectSuccessToast(page, "Règle enregistrée.");

  await page.reload();
  await expect(page.getByRole("row").filter({ hasText: keptRace.name })).toBeVisible();
  await expect(removedRaceRow).toHaveCount(0);
});

test("deleting a passage import rule requires a confirmation", async ({ page, adminData }) => {
  const rule = await adminData.createImportRule();
  const deleteButton = page.getByRole("button", { name: "Supprimer la règle" });

  await page.goto(`/admin/passage-import-rules/${rule.id}`);

  const dismissPromise = answerNextConfirm(page, "dismiss");
  await deleteButton.click();
  expect(await dismissPromise).toBe("Êtes-vous sûr de vouloir supprimer cette règle d'import de passages ?");

  await page.reload();
  await expect(page.getByLabel("URL du fichier DAG")).toHaveValue(rule.url);

  const acceptPromise = answerNextConfirm(page, "accept");
  await deleteButton.click();
  await acceptPromise;

  await expectSuccessToast(page, "Règle supprimée.");
  await expect(page).toHaveURL("/admin/passage-import-rules");
  await expect(page.getByText("http://example.com/dag.txt")).toBeVisible();
  await expect(page.getByText(rule.url)).toHaveCount(0);
});
