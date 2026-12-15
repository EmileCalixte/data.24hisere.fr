import { expect, test } from "@playwright/test";
import { expectSearchParams } from "../../../helpers/searchParams";

const RACE_URL = "/races?tab=ranking&edition=8&race=21";

test.describe("desktop ranking table", () => {
  // Wide enough to display the full ranking table instead of the responsive one
  test.use({ viewport: { width: 1440, height: 900 } });

  test("displays the scratch mixed ranking", async ({ page }) => {
    await page.goto(RACE_URL);

    const table = page.locator("#ranking-table");

    await expect(table.getByText("Championnats de France de 24 heures : Classement scratch mixte")).toBeVisible();

    for (const header of ["Classement", "Doss.", "Nom", "Nb. tours", "Distance", "Vitesse moy.", "Écart 1er"]) {
      await expect(table.getByRole("columnheader", { name: header, exact: true })).toBeVisible();
    }

    await expect(table.locator("tbody tr")).toHaveCount(155);
  });

  test("displays the expected podium", async ({ page }) => {
    await page.goto(RACE_URL);

    const rows = page.locator("#ranking-table tbody tr");

    await expect(rows.nth(0)).toContainText("PHILIPPE Césaire");
    await expect(rows.nth(0)).toContainText("257,437 km");
    await expect(rows.nth(0)).toContainText("10,73 km/h");

    await expect(rows.nth(1)).toContainText("ROUX Théodore");
    await expect(rows.nth(1)).toContainText("251,530 km");
    await expect(rows.nth(1)).toContainText("+5 tours");

    await expect(rows.nth(2)).toContainText("GERARD Armel");
    await expect(rows.nth(2)).toContainText("243,814 km");
    await expect(rows.nth(2)).toContainText("+12 tours");
  });

  test("filters the ranking by category", async ({ page }) => {
    await page.goto(RACE_URL);

    await page.getByLabel(/^Catégorie/).selectOption("M1");

    await expectSearchParams(page, { category: "M1" });

    const table = page.locator("#ranking-table");
    const rows = table.locator("tbody tr");

    await expect(table.getByText("Championnats de France de 24 heures : Classement M1 mixte")).toBeVisible();
    await expect(rows).toHaveCount(12);

    for (const row of await rows.all()) {
      await expect(row.locator("td").first()).toContainText(/ M1$/);
    }
  });

  test("filters the ranking by gender", async ({ page }) => {
    await page.goto(RACE_URL);

    await page.getByLabel("Femme").click();
    await expect(page.getByLabel("Femme")).toBeChecked();

    await expectSearchParams(page, { gender: "F" });

    const table = page.locator("#ranking-table");
    const rows = table.locator("tbody tr");

    await expect(table.getByText("Championnats de France de 24 heures : Classement scratch femmes")).toBeVisible();
    await expect(rows).toHaveCount(38);

    for (const row of await rows.all()) {
      await expect(row.locator("td").first()).toContainText(/ F$/);
    }
  });

  test("displays the ranking at a given race time", async ({ page }) => {
    await page.goto(RACE_URL);

    const okButton = page.getByRole("button", { name: "OK" });

    await expect(okButton).toBeHidden();

    await page.getByLabel("Au temps de course").click();
    await expect(page.getByLabel("Au temps de course")).toBeChecked();

    await expectSearchParams(page, { timeMode: "at" });
    await expect(okButton).toBeVisible();
    await expect(okButton).toBeDisabled();

    const hoursInput = page.getByRole("textbox", { name: "Heures" });
    await hoursInput.fill("12");
    await hoursInput.blur();

    await expect(okButton).toBeEnabled();
    await okButton.click();

    await expectSearchParams(page, { timeMode: "at", rankingTime: "43200" });

    const table = page.locator("#ranking-table");

    await expect(
      table.getByText("Championnats de France de 24 heures : Classement scratch mixte à 12:00:00 de course"),
    ).toBeVisible();
    await expect(table.getByRole("columnheader", { name: "Dernier passage" })).toBeVisible();
    await expect(table.locator("tbody tr").first()).not.toContainText("257,437 km");
    await expect(okButton).toBeDisabled();
  });

  test("runner name links to runner details", async ({ page }) => {
    await page.goto(RACE_URL);

    await page.locator("#ranking-table").getByRole("link", { name: "PHILIPPE Césaire" }).click();

    await expect(page).toHaveURL(/\/runner-details\/582\?race=21$/);
  });

  test("ranking filters are cleared when leaving the tab", async ({ page }) => {
    await page.goto(`${RACE_URL}&category=M1&gender=M`);

    await expect(page.locator("#ranking-table").getByText("Classement M1 hommes")).toBeVisible();

    await page.getByRole("tab", { name: "Statistiques" }).click();

    await expectSearchParams(page, { tab: "stats", category: null, gender: null });
  });
});

test.describe("responsive ranking table", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("displays the responsive table on small screens", async ({ page }) => {
    await page.goto(RACE_URL);

    const table = page.locator("#ranking-table");

    await expect(table.getByText("Championnats de France de 24 heures : Classement scratch mixte")).toBeVisible();
    await expect(table.getByRole("link", { name: "Consulter les détails du coureur Césaire Philippe" })).toBeVisible();
    await expect(table.getByRole("columnheader", { name: "Doss." })).toHaveCount(0);
  });
});
