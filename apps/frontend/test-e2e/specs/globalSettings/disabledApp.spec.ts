import { expect } from "@playwright/test";
import { test } from "../../helpers/globalSettings";
import { expectSuccessToast } from "../../helpers/toast";
import { openVisitorPage } from "../../helpers/visitorPage";

test("disabled app page displays the current setting and a preview of the message", async ({ page }) => {
  await page.goto("/admin/disabled-app");

  await expect(page.getByLabel("Application active")).toBeChecked();
  await expect(page.getByLabel("Message affiché si application non active")).not.toBeEmpty();
  await expect(page.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
  await expect(page.getByRole("heading", { name: "Maintenance en cours" })).toBeVisible();
});

test("disabling the app replaces public pages with the message for visitors", async ({ page, browser }) => {
  const enabledCheckbox = page.getByLabel("Application active");
  const saveButton = page.getByRole("button", { name: "Enregistrer" });
  const visitorPage = await openVisitorPage(browser);
  const visitorMessage = visitorPage.getByRole("heading", { name: "Maintenance E2E", level: 2 });
  const visitorRanking = visitorPage.locator("#ranking-table");
  const visitorRacesLink = visitorPage.locator('a[href="/races"]');

  await visitorPage.goto("/races?edition=8&race=21");
  await expect(visitorRanking).toBeVisible();
  await expect(visitorRacesLink).not.toHaveCount(0);

  await page.goto("/admin/disabled-app");
  await expect(enabledCheckbox).toBeChecked();
  await enabledCheckbox.uncheck();
  await page
    .getByLabel("Message affiché si application non active")
    .fill("<h2>Maintenance E2E</h2><p>Retour à <strong>midi</strong></p>");
  await expect(page.locator("#disabled-app-message-preview")).toHaveText("Maintenance E2ERetour à midi");
  await saveButton.click();
  await expectSuccessToast(page, "Paramètres enregistrés.");
  await expect(page.locator("#app-header-admin-section")).toContainText("Application désactivée");

  for (const path of ["/races?edition=8&race=21", "/runner-details/79", "/runner-details/search"]) {
    await visitorPage.goto(path);
    await expect(visitorMessage).toBeVisible();
    await expect(visitorPage).toHaveTitle(/^Application désactivée - /);
    await expect(visitorRanking).toHaveCount(0);
    await expect(visitorRacesLink).toHaveCount(0);
  }

  // These pages remain accessible
  await visitorPage.goto("/about");
  await expect(visitorPage.getByRole("heading", { level: 1 })).toHaveText("À propos");
  await visitorPage.goto("/login");
  await expect(visitorPage.getByRole("heading", { level: 1 })).toHaveText("Connexion");
  await expect(visitorMessage).toHaveCount(0);

  // Administrators can still browse the app
  await page.goto("/races?edition=8&race=21");
  await expect(page.locator("main table").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Maintenance E2E" })).toHaveCount(0);

  await page.goto("/admin/disabled-app");
  await expect(enabledCheckbox).not.toBeChecked();
  await expect(saveButton).toBeDisabled();
  await enabledCheckbox.check();
  await saveButton.click();
  await expectSuccessToast(page, "Paramètres enregistrés.");
  await expect(page.locator("#app-header-admin-section")).not.toContainText("Application désactivée");

  await visitorPage.goto("/races?edition=8&race=21");
  await expect(visitorRanking).toBeVisible();
  await expect(visitorMessage).toHaveCount(0);
});
