import { expect } from "@playwright/test";
import { test } from "../../../helpers/adminData";
import { answerNextConfirm } from "../../../helpers/dialog";
import { expectSuccessToast } from "../../../helpers/toast";

test("creating a custom category opens its details", async ({ page, adminData }) => {
  const code = adminData.uniqueCategoryCode();
  const name = adminData.uniqueName("Catégorie");

  await page.goto("/admin/custom-runner-categories");
  await page.getByRole("main").getByRole("link", { name: "Créer" }).click();

  await expect(page).toHaveURL("/admin/custom-runner-categories/create");
  await page.getByLabel("Code").fill(code.toLowerCase());
  await expect(page.getByLabel("Code")).toHaveValue(code);
  await page.getByLabel("Nom").fill(name);
  await page.getByRole("button", { name: "Enregistrer" }).click();

  await expectSuccessToast(page, "Catégorie de coureurs personnalisée créée.");
  await expect(page).toHaveURL(/\/admin\/custom-runner-categories\/\d+$/);

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Détails de la catégorie personnalisée ${name}`);
  await expect(page.getByLabel("Code")).toHaveValue(code);
  await expect(page.getByLabel("Nom")).toHaveValue(name);
  await expect(page.getByText("Aucun coureur n'est assigné à cette catégorie.")).toBeVisible();

  await page.goto("/admin/custom-runner-categories");
  await expect(page.getByRole("row").filter({ hasText: name }).getByRole("cell")).toHaveText([
    `${code} – ${name}`,
    "0",
  ]);
});

test("a custom category cannot use the code of another one", async ({ page, adminData }) => {
  const category = await adminData.createCustomCategory();
  const saveButton = page.getByRole("button", { name: "Enregistrer" });

  await page.goto("/admin/custom-runner-categories/create");
  await page.getByLabel("Nom").fill(adminData.uniqueName("Doublon"));
  await page.getByLabel("Code").fill("HD");
  await expect(saveButton).toBeDisabled();
  await page.getByLabel("Code").fill(adminData.uniqueCategoryCode());
  await expect(saveButton).toBeEnabled();

  await page.goto(`/admin/custom-runner-categories/${category.id}`);
  await expect(page.getByLabel("Code")).toHaveValue(category.code);
  await page.getByLabel("Nom").fill(adminData.uniqueName("Renommée"));
  await expect(saveButton).toBeEnabled();
  await page.getByLabel("Code").fill("HD");
  await expect(saveButton).toBeDisabled();
});

test("editing a custom category is persisted", async ({ page, adminData }) => {
  const category = await adminData.createCustomCategory();
  const newCode = adminData.uniqueCategoryCode();
  const newName = adminData.uniqueName("Renommée");
  const saveButton = page.getByRole("button", { name: "Enregistrer" });

  await page.goto(`/admin/custom-runner-categories/${category.id}`);
  await expect(page.getByLabel("Nom")).toHaveValue(category.name);
  await expect(saveButton).toBeDisabled();

  await page.getByLabel("Code").fill(newCode);
  await page.getByLabel("Nom").fill(newName);
  await saveButton.click();
  await expectSuccessToast(page, "Catégorie de coureurs personnalisée enregistrée.");

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Détails de la catégorie personnalisée ${newName}`);
  await expect(page.getByLabel("Code")).toHaveValue(newCode);
  await expect(page.getByLabel("Nom")).toHaveValue(newName);
  await expect(saveButton).toBeDisabled();
});

test("deleting a custom category requires a confirmation", async ({ page, adminData }) => {
  const category = await adminData.createCustomCategory();
  const deleteButton = page.getByRole("button", { name: "Supprimer la catégorie" });

  await page.goto(`/admin/custom-runner-categories/${category.id}`);

  const dismissPromise = answerNextConfirm(page, "dismiss");
  await deleteButton.click();
  expect(await dismissPromise).toBe("Êtes-vous sûr de vouloir supprimer cette catégorie ?");

  await page.reload();
  await expect(page.getByLabel("Nom")).toHaveValue(category.name);

  const acceptPromise = answerNextConfirm(page, "accept");
  await deleteButton.click();
  await acceptPromise;

  await expectSuccessToast(page, "Catégorie de coureurs personnalisée supprimée.");
  await expect(page).toHaveURL("/admin/custom-runner-categories");
  await expect(page.getByRole("link", { name: "HD – Handisport" })).toBeVisible();
  await expect(page.getByRole("link", { name: category.name })).toHaveCount(0);
});
