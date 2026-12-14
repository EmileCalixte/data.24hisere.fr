import { expect, type Locator, type Page, test } from "@playwright/test";
import fs from "node:fs/promises";

const RUNNER_URL = "/runner-details/79?race=22&tab=stats";

function getLapCard(page: Page, title: string): Locator {
  return page.getByRole("heading", { level: 3, name: new RegExp(`^${title}\\s:`) }).locator("xpath=..");
}

test.beforeEach(async ({ page }) => {
  await page.goto(RUNNER_URL);
});

test("rankings table shows the runner ranks and gaps", async ({ page }) => {
  const rows = page.getByRole("table").locator("tbody tr");

  await expect(rows).toHaveCount(4);
  await expect(rows.nth(0).getByRole("cell")).toHaveText(["Scratch", "21 / 125", "+57 tours", "+1 tour"]);
  await expect(rows.nth(1).getByRole("cell")).toHaveText(["Féminin", "7 / 34", "+34 tours", "+1 tour"]);
  await expect(rows.nth(2).getByRole("cell")).toHaveText(["M8 mixte", "4 / 16", "+44 tours", "+6 tours"]);
  await expect(rows.nth(3).getByRole("cell")).toHaveText(["M8 Féminin", "2 / 3", "+6 tours", "+6 tours"]);
});

test("general data shows the runner totals", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 3, name: "Données générales" })).toBeVisible();
  await expect(page.getByText(/^Nombre de tours\s:\s123/)).toBeVisible();
  await expect(page.getByText(/^Distance totale\s:\s133,791 km$/)).toBeVisible();
  await expect(page.getByText(/^Vitesse moyenne\s:\s5,57 km\/h$/)).toBeVisible();
  await expect(page.getByText(/^Allure moyenne\s:\s10m\s45s \/ km$/)).toBeVisible();
  await expect(page.getByText(/^100 km split\s:\s17:43:39/)).toBeVisible();
});

test("fastest and slowest laps are shown", async ({ page }) => {
  const fastestLapCard = getLapCard(page, "Tour le plus rapide");
  await expect(fastestLapCard.getByRole("heading")).toHaveText(/^Tour le plus rapide\s:\s08m\s22s$/);
  await expect(fastestLapCard.getByRole("listitem")).toHaveText([
    "Tour n° 123 à 23:57:31 de course",
    /^Vitesse\s:\s7,74 km\/h$/,
    /^Allure\s:\s07m\s45s \/ km$/,
  ]);

  const slowestLapCard = getLapCard(page, "Tour le plus lent");
  await expect(slowestLapCard.getByRole("heading")).toHaveText(/^Tour le plus lent\s:\s19m\s10s$/);
  await expect(slowestLapCard.getByRole("listitem")).toHaveText([
    "Tour n° 93 à 18:02:49 de course",
    /^Vitesse\s:\s3,38 km\/h$/,
    /^Allure\s:\s17m\s45s \/ km$/,
  ]);
});

test("laps timeline shows every passage from start to finish", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 3, name: /^Détails des tours/ })).toBeVisible();
  await expect(page.getByText(/^Distance du tour\s:\s1\s079,23 m$/)).toBeVisible();

  await expect(page.getByText("Départ – 00:00:00", { exact: true })).toBeVisible();
  await expect(page.getByText("Distance initiale (711 m) – 07m 07s", { exact: true })).toBeVisible();
  await expect(page.getByText("Passage n° 1 – 00:07:07", { exact: true })).toBeVisible();
  await expect(page.getByText("Tour n° 123 – 08m 22s", { exact: true })).toBeVisible();
  await expect(page.getByText("Distance finale (335 m) – 02m 29s", { exact: true })).toBeVisible();
  await expect(page.getByText("Fin – 24:00:00", { exact: true })).toBeVisible();

  await expect(page.getByText("(meilleur tour)")).toHaveCount(1);
  await expect(page.getByText("(meilleur tour)").locator("xpath=..")).toHaveText(
    /^7,74 km\/h – 07m\s45s \/ km\s*\(meilleur tour\)$/,
  );
  await expect(page.getByText("(tour le + lent)")).toHaveCount(1);
  await expect(page.getByText("(tour le + lent)").locator("xpath=..")).toHaveText(
    /^3,38 km\/h – 17m\s45s \/ km\s*\(tour le \+ lent\)$/,
  );
});

test("DUV link opens the runner DUV page in a new tab", async ({ page }) => {
  const duvLink = page.getByRole("link", { name: "Voir ce coureur sur DUV" });

  await expect(duvLink).toHaveAttribute("href", "https://statistik.d-u-v.org/getresultperson.php?runner=2044492");
  await expect(duvLink).toHaveAttribute("target", "_blank");
});

test("laps can be downloaded as an Excel file", async ({ page }) => {
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Télécharger au format Excel" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toBe(
    "Céline Dumont - 24 heures open - 2026 - 8ème édition (Championnats de France).xlsx",
  );

  const { size } = await fs.stat(await download.path());
  expect(size).toBeGreaterThan(0);
});
