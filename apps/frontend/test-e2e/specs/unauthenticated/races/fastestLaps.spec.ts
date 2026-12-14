import { expect, type Page, test } from "@playwright/test";
import { expectSearchParams } from "../../../helpers/searchParams";

const RACE_URL = "/races?tab=fastestLaps&edition=8&race=21";

function getRows(page: Page): ReturnType<Page["locator"]> {
  return page.getByRole("tabpanel").locator("tbody tr");
}

function getPaginationButton(page: Page, name: string): ReturnType<Page["getByRole"]> {
  return page.locator(".pagination").getByRole("button", { name, exact: true });
}

async function getColumnValues(page: Page, columnIndex: number): Promise<string[]> {
  return await getRows(page)
    .locator(`td:nth-child(${columnIndex + 1})`)
    .allInnerTexts();
}

test("displays only the best lap of each runner by default", async ({ page }) => {
  await page.goto(RACE_URL);

  await expect(
    page.getByRole("heading", { name: "Tours les plus rapides sur la course Championnats de France de 24 heures" }),
  ).toBeVisible();
  await expect(page.getByLabel("Uniquement le meilleur tour de chaque coureur")).toBeChecked();

  const rows = getRows(page);

  await expect(rows).toHaveCount(50);
  await expect(rows.nth(0)).toContainText("BRUN André");
  await expect(rows.nth(0)).toContainText("03m 40s");
  await expect(rows.nth(0)).toContainText("17,66 km/h");
  await expect(rows.nth(0)).toContainText("03m 23s / km");

  const bibNumbers = await getColumnValues(page, 0);
  expect(new Set(bibNumbers).size).toBe(bibNumbers.length);

  await expect(getPaginationButton(page, "3")).toBeVisible();
  await expect(getPaginationButton(page, "4")).toHaveCount(0);
});

test("paginates the fastest laps", async ({ page }) => {
  await page.goto(RACE_URL);
  await expect(getRows(page)).toHaveCount(50);

  await getPaginationButton(page, "3").click();

  await expectSearchParams(page, { page: "3" });
  await expect(getRows(page)).toHaveCount(45);
});

test("direct link opens the requested page", async ({ page }) => {
  await page.goto(`${RACE_URL}&page=3`);

  await expect(getRows(page)).toHaveCount(45);
  await expect(getPaginationButton(page, "3")).toBeDisabled();
  await expectSearchParams(page, { page: "3" });
});

test("displays all laps of all runners", async ({ page }) => {
  await page.goto(RACE_URL);
  await expect(getRows(page)).toHaveCount(50);

  await page.getByLabel("Tous les tours de tous les coureurs").click();
  await expect(page.getByLabel("Tous les tours de tous les coureurs")).toBeChecked();

  await expectSearchParams(page, { show: "all" });

  const rows = getRows(page);

  await expect(rows.nth(0)).toContainText("BRUN André");
  await expect(rows.nth(1)).toContainText("BRUN André");

  // Last page button
  await page.locator(".pagination button").last().click();

  await expectSearchParams(page, { show: "all", page: "421" });
  await expect(rows).toHaveCount(31);
  await expect(getPaginationButton(page, "421")).toBeVisible();
  await expect(getPaginationButton(page, "422")).toHaveCount(0);
});

test("changing a filter resets the page", async ({ page }) => {
  await page.goto(RACE_URL);
  await getPaginationButton(page, "3").click();
  await expect(getRows(page)).toHaveCount(45);

  await page.getByLabel("Tous les tours de tous les coureurs").click();
  await expect(page.getByLabel("Tous les tours de tous les coureurs")).toBeChecked();

  await expectSearchParams(page, { show: "all", page: null });
  await expect(getPaginationButton(page, "1")).toBeDisabled();
});

test("filters the fastest laps by race time window", async ({ page }) => {
  await page.goto(RACE_URL);
  await expect(getRows(page)).toHaveCount(50);

  const fromHoursInput = page.getByRole("group", { name: "À partir de" }).getByRole("textbox", { name: "Heures" });
  await fromHoursInput.fill("10");
  await fromHoursInput.blur();

  const toHoursInput = page.getByRole("group", { name: "Jusqu'à" }).getByRole("textbox", { name: "Heures" });
  await toHoursInput.fill("12");
  await toHoursInput.blur();

  await expectSearchParams(page, { fromRaceTime: "36000", toRaceTime: "43200" });
  await expect(getRows(page).first()).not.toContainText("BRUN André");

  // Rows are briefly replaced by a loader while the deferred content updates
  await expect
    .poll(async () => {
      const raceTimes = await getColumnValues(page, 3);

      return raceTimes.length > 0 && raceTimes.every((raceTime) => raceTime >= "10:00:00" && raceTime <= "12:00:00");
    })
    .toBe(true);
});
