import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectSearchParams } from "../../../helpers/searchParams";

const RUNNER_URL = "/runner-details/79?race=22&tab=split";

function getRows(page: Page): Locator {
  return page.getByRole("table").locator("tbody tr");
}

test("regular intervals of 50 km are shown by default", async ({ page }) => {
  await page.goto(RUNNER_URL);

  await expect(page.getByRole("tab", { name: "Temps intermédiaires" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("radio", { name: "Intervalles réguliers" })).toBeChecked();
  await expect(page.getByLabel("Tous les")).toHaveValue("50");

  const rows = getRows(page);
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0).getByRole("cell")).toHaveText([
    "0,0 km → 50,0 km",
    "00:00:00",
    "≈ 08:34:37",
    "≈ 08:34:37",
    "5,83 km/h",
    "10m 17s / km",
  ]);
  await expect(rows.nth(1).getByRole("cell")).toHaveText([
    "50,0 km → 100,0 km",
    "≈ 08:34:37",
    "17:43:39",
    "≈ 09:09:01",
    "5,46 km/h",
    "10m 58s / km",
  ]);
  await expect(page.getByText(/^Les temps précédés du symbole/)).toBeVisible();
});

test("changing the regular interval updates the sections", async ({ page }) => {
  await page.goto(RUNNER_URL);
  await expect(getRows(page)).toHaveCount(2);

  await page.getByLabel("Tous les").fill("25");

  await expectSearchParams(page, { regularInterval: "25000" });
  const rows = getRows(page);
  await expect(rows.locator("td:first-child")).toHaveText([
    "0,0 km → 25,0 km",
    "25,0 km → 50,0 km",
    "50,0 km → 75,0 km",
    "75,0 km → 100,0 km",
    "100,0 km → 125,0 km",
  ]);
  await expect(rows.nth(4).getByRole("cell")).toHaveText([
    "100,0 km → 125,0 km",
    "17:43:39",
    "≈ 22:39:20",
    "≈ 04:55:41",
    "5,07 km/h",
    "11m 49s / km",
  ]);
});

test("regular interval longer than the runner distance shows an error", async ({ page }) => {
  await page.goto(`${RUNNER_URL}&regularInterval=150000`);

  await expect(page.getByRole("alert")).toHaveText(
    /^Choisissez un intervalle inférieur à la distance du coureur \(inférieur à\s133,456 km\)\.$/,
  );
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("custom intervals can be added and removed", async ({ page }) => {
  await page.goto(`${RUNNER_URL}&regularInterval=25000`);

  await page.getByRole("radio", { name: "Intervalles personnalisés" }).click();

  await expect(page.getByRole("radio", { name: "Intervalles personnalisés" })).toBeChecked();
  await expectSearchParams(page, { splitTimesMode: "custom", regularInterval: null });
  await expect(
    page.getByText("Ajoutez au moins une distance intermédiaire pour afficher les sections correspondantes."),
  ).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);

  const intervalInput = page.getByLabel("Ajouter un intervalle à");
  await intervalInput.fill("100");
  await page.getByRole("button", { name: "Ajouter l'intervalle 100,0 kilomètres" }).click();
  await expect(intervalInput).toHaveValue("");
  await intervalInput.fill("42.195");
  await intervalInput.press("Enter");

  await expectSearchParams(page, { customIntervals: "42195,100000" });
  const rows = getRows(page);
  await expect(rows.nth(0).getByRole("cell")).toHaveText([
    "0,0 km → 42,195 km",
    "00:00:00",
    "≈ 07:11:35",
    "≈ 07:11:35",
    "5,87 km/h",
    "10m 13s / km",
  ]);
  await expect(rows.nth(1).getByRole("cell")).toHaveText([
    "42,195 km → 100,0 km",
    "≈ 07:11:35",
    "17:43:39",
    "≈ 10:32:03",
    "5,49 km/h",
    "10m 56s / km",
  ]);

  await page.getByRole("button", { name: "Enlever l'intervalle 42,195 kilomètres" }).click();

  await expectSearchParams(page, { customIntervals: "100000" });
  await expect(rows.locator("td:first-child")).toHaveText(["0,0 km → 100,0 km"]);
});

test("invalid custom intervals cannot be added", async ({ page }) => {
  await page.goto(`${RUNNER_URL}&splitTimesMode=custom&customIntervals=100000`);

  const intervalInput = page.getByLabel("Ajouter un intervalle à");
  const addButton = page.getByRole("button", { name: /^Ajouter l'intervalle/ });

  await intervalInput.fill("0.5");
  await expect(page.getByRole("alert")).toHaveText("Choisissez un intervalle d'au moins 1 km.");
  await expect(addButton).toBeDisabled();

  await intervalInput.fill("200");
  await expect(page.getByRole("alert")).toHaveText(
    /^Choisissez un intervalle inférieur à la distance du coureur \(inférieur à\s133,456 km\)\.$/,
  );
  await expect(addButton).toBeDisabled();

  await intervalInput.fill("100.5");
  await expect(page.getByRole("alert")).toHaveText(
    "Cet intervalle est trop proche d'un intervalle existant (écart minimum : 1 km).",
  );
  await expect(addButton).toBeDisabled();

  await intervalInput.press("Enter");
  await expectSearchParams(page, { customIntervals: "100000" });
});

test("invalid custom intervals from the URL are removed", async ({ page }) => {
  await page.goto(`${RUNNER_URL}&splitTimesMode=custom&customIntervals=500,42195,100000,100500,200000`);

  await expectSearchParams(page, { splitTimesMode: "custom", customIntervals: "42195,100000" });
  await expect(getRows(page).locator("td:first-child")).toHaveText(["0,0 km → 42,195 km", "42,195 km → 100,0 km"]);
});

test("split times params are removed when leaving the tab", async ({ page }) => {
  await page.goto(`${RUNNER_URL}&splitTimesMode=custom&customIntervals=42195`);
  await expect(getRows(page)).toHaveCount(1);

  await page.getByRole("tab", { name: "Statistiques détaillées" }).click();

  await expectSearchParams(page, {
    tab: "stats",
    splitTimesMode: null,
    regularInterval: null,
    customIntervals: null,
  });
});
