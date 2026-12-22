import { expect } from "@playwright/test";
import { test } from "../../helpers/globalSettings";
import { expectSuccessToast } from "../../helpers/toast";
import { openVisitorPage } from "../../helpers/visitorPage";

test("global information message page displays the current setting and a preview of the message", async ({ page }) => {
  await page.goto("/admin/global-information-message");

  await expect(page.getByLabel("Message visible")).not.toBeChecked();
  await expect(page.getByLabel("Message affiché en haut de l'application")).not.toBeEmpty();
  await expect(page.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
  await expect(page.getByText("Information importante", { exact: true })).toBeVisible();
});

test("the global information message is only displayed on public pages when it is visible", async ({
  page,
  browser,
}) => {
  const visibleCheckbox = page.getByLabel("Message visible");
  const saveButton = page.getByRole("button", { name: "Enregistrer" });
  const visitorPage = await openVisitorPage(browser);
  const visitorBanner = visitorPage.locator("#global-information-message-banner");

  await page.goto("/admin/global-information-message");
  await page.getByLabel("Message affiché en haut de l'application").fill("<p>Message <strong>E2E</strong></p>");
  await expect(page.locator("#global-information-message-preview")).toHaveText("Message E2E");
  await saveButton.click();
  await expectSuccessToast(page, "Paramètres enregistrés.");

  await visitorPage.goto("/races?edition=8&race=21");
  await expect(visitorPage.locator("#ranking-table")).toBeVisible();
  await expect(visitorBanner).toHaveCount(0);

  await page.reload();
  await expect(page.locator("#global-information-message-preview")).toHaveText("Message E2E");
  await visibleCheckbox.check();
  await saveButton.click();
  await expectSuccessToast(page, "Paramètres enregistrés.");
  await expect(saveButton).toBeDisabled();

  for (const path of ["/races?edition=8&race=21", "/runner-details/79"]) {
    await visitorPage.goto(path);
    await expect(visitorBanner).toHaveText("Message E2E");
    await expect(visitorBanner.locator("strong")).toHaveText("E2E");
  }

  await visitorPage.goto("/about");
  await expect(visitorPage.getByRole("heading", { level: 1 })).toHaveText("À propos");
  await expect(visitorBanner).toHaveCount(0);

  await visibleCheckbox.uncheck();
  await saveButton.click();
  await expect(saveButton).toBeDisabled();

  await visitorPage.goto("/races?edition=8&race=21");
  await expect(visitorPage.locator("#ranking-table")).toBeVisible();
  await expect(visitorBanner).toHaveCount(0);
});

test("an empty global information message is not displayed", async ({ page, browser }) => {
  const messageInput = page.getByLabel("Message affiché en haut de l'application");
  const visitorPage = await openVisitorPage(browser);

  await page.goto("/admin/global-information-message");
  await expect(messageInput).not.toBeEmpty();
  await messageInput.fill("");
  await page.getByLabel("Message visible").check();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expectSuccessToast(page, "Paramètres enregistrés.");

  await page.reload();
  await expect(page.getByLabel("Message visible")).toBeChecked();
  await expect(messageInput).toBeEmpty();

  await visitorPage.goto("/races?edition=8&race=21");
  await expect(visitorPage.locator("#ranking-table")).toBeVisible();
  await expect(visitorPage.locator("#global-information-message-banner")).toHaveCount(0);
});
