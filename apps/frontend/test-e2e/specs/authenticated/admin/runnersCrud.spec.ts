import { expect } from "@playwright/test";
import { test } from "../../../helpers/adminData";
import { answerNextConfirm } from "../../../helpers/dialog";
import { expectSuccessToast } from "../../../helpers/toast";

test("creating a runner opens their details with the submitted information", async ({ page, adminData }) => {
  const lastname = adminData.uniqueName("Coureur");

  await page.goto("/admin/runners");
  await page.getByRole("main").getByRole("link", { name: "Créer" }).click();

  await expect(page).toHaveURL("/admin/runners/create");
  await page.getByLabel("Prénom").fill("Camille");
  await page.getByLabel("Nom de famille").fill(lastname);
  await page.getByLabel("Année de naissance").fill("1985");
  await page.getByLabel("Pays").selectOption({ label: "Belgique" });
  await page.getByLabel("Femme").check();
  await page.getByLabel("Identifiant DUV").fill("123456789");
  await page.getByLabel("Visible publiquement").uncheck();
  await page.getByRole("button", { name: "Enregistrer" }).click();

  await expectSuccessToast(page, "Coureur créé.");
  await expect(page).toHaveURL(/\/admin\/runners\/\d+$/);

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Détails du coureur Camille ${lastname}`);
  await expect(page.getByLabel("Prénom")).toHaveValue("Camille");
  await expect(page.getByLabel("Nom de famille")).toHaveValue(lastname);
  await expect(page.getByLabel("Année de naissance")).toHaveValue("1985");
  await expect(page.getByLabel("Pays")).toHaveValue("BEL");
  await expect(page.getByLabel("Femme")).toBeChecked();
  await expect(page.getByLabel("Identifiant DUV")).toHaveValue("123456789");
  await expect(page.getByLabel("Visible publiquement")).not.toBeChecked();
  await expect(page.getByText("Ce coureur n'est enregistré comme participant sur aucune course.")).toBeVisible();
});

test("editing a runner is persisted", async ({ page, adminData }) => {
  const runner = await adminData.createRunner();
  const newLastname = adminData.uniqueName("Renommé");
  const saveButton = page.getByRole("button", { name: "Enregistrer" });

  await page.goto(`/admin/runners/${runner.id}`);
  await expect(page.getByLabel("Nom de famille")).toHaveValue(runner.lastname);
  await expect(saveButton).toBeDisabled();

  await page.getByLabel("Nom de famille").fill(newLastname);
  await page.getByLabel("Année de naissance").fill("1990");
  await page.getByLabel("Homme").check();
  await page.getByLabel("Pays").selectOption({ label: "(Pas de pays)" });
  await saveButton.click();

  await expectSuccessToast(page, "Coureur enregistré.");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Détails du coureur Camille ${newLastname}`);

  await page.reload();
  await expect(page.getByLabel("Nom de famille")).toHaveValue(newLastname);
  await expect(page.getByLabel("Année de naissance")).toHaveValue("1990");
  await expect(page.getByLabel("Homme")).toBeChecked();
  await expect(page.getByLabel("Pays").locator("option:checked")).toHaveText("(Pas de pays)");
  await expect(saveButton).toBeDisabled();
});

test("deleting a runner requires a confirmation and removes their participations", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id);
  const runner = await adminData.createRunner();
  await adminData.addParticipant(race.id, runner.id, 1);
  await adminData.createPassage(race, runner.id, 600);
  const deleteButton = page.getByRole("button", { name: "Supprimer le coureur" });

  await page.goto(`/admin/runners/${runner.id}`);

  const dismissPromise = answerNextConfirm(page, "dismiss");
  await deleteButton.click();
  expect(await dismissPromise).toBe("Êtes-vous sûr de vouloir supprimer ce coureur ?");

  await page.reload();
  await expect(page.getByLabel("Nom de famille")).toHaveValue(runner.lastname);

  const acceptPromise = answerNextConfirm(page, "accept");
  await deleteButton.click();
  await acceptPromise;

  await expectSuccessToast(page, "Coureur supprimé.");
  await expect(page).toHaveURL("/admin/runners");

  await page.goto(`/admin/races/${race.id}`);
  await expect(page.getByText("Aucun coureur ne participe à cette course.")).toBeVisible();
});
