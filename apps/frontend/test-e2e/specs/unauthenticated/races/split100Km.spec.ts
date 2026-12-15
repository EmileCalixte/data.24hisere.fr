import { expect, test } from "@playwright/test";
import { expectSearchParams } from "../../../helpers/searchParams";

const RACE_URL = "/races?tab=split100&edition=8&race=21";

const ESTIMATED_TIME_NOTE = "Le temps de passage à 100 km n'a pas été chronométré exactement à cette distance";

// Wide enough to display the full table instead of the responsive one
test.use({ viewport: { width: 1440, height: 900 } });

test("displays the 100 km split ranking", async ({ page }) => {
  await page.goto(RACE_URL);

  await expect(
    page.getByRole("heading", { name: "Passages aux 100 km sur la course Championnats de France de 24 heures" }),
  ).toBeVisible();

  const table = page.locator("#ranking-table");
  const rows = table.locator("tbody tr");

  await expect(table.getByText("Championnats de France de 24 heures : Passage aux 100 km scratch mixte")).toBeVisible();

  for (const header of ["Classement", "Doss.", "Nom", "Temps à 100 km", "Vitesse moy."]) {
    await expect(table.getByRole("columnheader", { name: header, exact: true })).toBeVisible();
  }

  await expect(rows).toHaveCount(145);

  await expect(rows.nth(0)).toContainText("PHILIPPE Césaire");
  await expect(rows.nth(0)).toContainText("08:09:34");
  await expect(rows.nth(0)).toContainText("12,26 km/h");

  await expect(rows.nth(1)).toContainText("DUFOUR Hervé");
  await expect(rows.nth(1)).toContainText("08:18:25");

  await expect(page.getByText(ESTIMATED_TIME_NOTE)).toHaveCount(0);
});

test("filters the 100 km split ranking", async ({ page }) => {
  await page.goto(RACE_URL);

  await page.getByLabel(/^Catégorie/).selectOption("M2");
  await expectSearchParams(page, { category: "M2" });

  await page.getByLabel("Femme").click();
  await expect(page.getByLabel("Femme")).toBeChecked();

  await expectSearchParams(page, { category: "M2", gender: "F" });

  const table = page.locator("#ranking-table");

  await expect(table.getByText("Championnats de France de 24 heures : Passage aux 100 km M2 femmes")).toBeVisible();

  for (const row of await table.locator("tbody tr").all()) {
    await expect(row.locator("td").first()).toContainText(/ M2-F$/);
  }
});

test("displays a note when some split times are estimated", async ({ page }) => {
  await page.goto("/races?tab=split100&edition=6&race=13");

  await expect(page.getByRole("heading", { name: "Passages aux 100 km sur la course 24 heures" })).toBeVisible();
  await expect(page.getByText(ESTIMATED_TIME_NOTE)).toBeVisible();
});

test("displays a message when no runner reached 100 km", async ({ page }) => {
  await page.goto("/races?tab=split100&edition=7&race=20");

  await expect(page.getByRole("heading", { name: "Passages aux 100 km sur la course 3 heures" })).toBeVisible();
  await expect(page.getByText("Aucun coureur n'a atteint les 100 km.")).toBeVisible();
  await expect(page.locator("#ranking-table")).toHaveCount(0);
});
