import { expect, test } from "@playwright/test";

test("disabled app page displays the current setting and a preview of the message", async ({ page }) => {
  await page.goto("/admin/disabled-app");

  await expect(page.getByLabel("Application active")).toBeChecked();
  await expect(page.getByLabel("Message affiché si application non active")).not.toBeEmpty();
  await expect(page.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
  await expect(page.getByRole("heading", { name: "Maintenance en cours" })).toBeVisible();
});

test("global information message page displays the current setting and a preview of the message", async ({ page }) => {
  await page.goto("/admin/global-information-message");

  await expect(page.getByLabel("Message visible")).not.toBeChecked();
  await expect(page.getByLabel("Message affiché en haut de l'application")).not.toBeEmpty();
  await expect(page.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
  await expect(page.getByText("Information importante", { exact: true })).toBeVisible();
});
