import { expect } from "@playwright/test";
import { test } from "../../../helpers/adminData";
import { expectErrorToast, expectSuccessToast } from "../../../helpers/toast";

test("creating an edition opens its details and adds it to the list", async ({ page, adminData }) => {
  const editionName = adminData.uniqueName("Edition");

  await page.goto("/admin/editions");
  await page.getByRole("main").getByRole("link", { name: "Créer" }).click();

  await expect(page).toHaveURL("/admin/editions/create");
  await page.getByLabel("Nom").fill(editionName);
  await page.getByRole("button", { name: "Enregistrer" }).click();

  await expectSuccessToast(page, "Édition créée.");
  await expect(page).toHaveURL(/\/admin\/editions\/\d+$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Détails de l'édition ${editionName}`);
  await expect(page.getByLabel("Nom")).toHaveValue(editionName);
  await expect(page.getByLabel("Visible publiquement")).not.toBeChecked();

  await page.goto("/admin/editions");
  await expect(page.getByRole("main").getByRole("link").filter({ hasText: editionName })).toBeVisible();
});

test("an edition can't be created with an already used name", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();

  await page.goto("/admin/editions/create");
  await page.getByLabel("Nom").fill(edition.name);
  await page.getByRole("button", { name: "Enregistrer" }).click();

  await expectErrorToast(page, "Une erreur est survenue lors de la création de l'édition.");
  await expect(page).toHaveURL("/admin/editions/create");
});

test("renaming an edition is persisted", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const newName = adminData.uniqueName("Renamed");
  const saveButton = page.getByRole("button", { name: "Enregistrer" });

  await page.goto(`/admin/editions/${edition.id}`);
  await expect(page.getByLabel("Nom")).toHaveValue(edition.name);
  await expect(saveButton).toBeDisabled();

  await page.getByLabel("Nom").fill(newName);
  await saveButton.click();

  await expectSuccessToast(page, "Édition enregistrée.");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Détails de l'édition ${newName}`);
  await expect(saveButton).toBeDisabled();

  await page.reload();
  await expect(page.getByLabel("Nom")).toHaveValue(newName);
});

test("deleting an edition requires a confirmation", async ({ page, adminData }) => {
  const edition = await adminData.createEdition();
  const editionLink = page.locator(`main a[href="/admin/editions/${edition.id}"]`);
  const deleteButton = page.getByRole("button", { name: "Supprimer l'édition" });

  await page.goto("/admin/editions");
  await editionLink.click();

  const dialogMessages: string[] = [];
  page.once("dialog", (dialog) => {
    dialogMessages.push(dialog.message());
    void dialog.dismiss();
  });
  await deleteButton.click();
  expect(dialogMessages).toEqual(["Êtes-vous sûr de vouloir supprimer cette édition ?"]);

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Détails de l'édition ${edition.name}`);

  page.once("dialog", (dialog) => {
    void dialog.accept();
  });
  await deleteButton.click();

  await expectSuccessToast(page, "Édition supprimée.");
  await expect(page).toHaveURL("/admin/editions");
  await expect(page.locator('main a[href="/admin/editions/5"]')).toBeVisible();
  await expect(editionLink).toHaveCount(0);
});
