import { expect, test } from "@playwright/test";
import { expectSearchParams } from "../../../helpers/searchParams";

const RACE_URL = "/races?tab=stats&edition=8&race=21";
const BASIC_RANKING_RACE_URL = "/races?tab=stats&edition=1&race=1";

test("displays runner counts per gender", async ({ page }) => {
  await page.goto(RACE_URL);

  const panel = page.getByRole("tabpanel");

  await expect(
    panel.getByRole("heading", { name: "Statistiques de la course Championnats de France de 24 heures" }),
  ).toBeVisible();

  const allTab = panel.getByRole("tab", { name: "Tous (155)" });
  const maleTab = panel.getByRole("tab", { name: "Hommes (117)" });
  const femaleTab = panel.getByRole("tab", { name: "Femmes (38)" });

  await expect(allTab).toHaveAttribute("aria-selected", "true");
  await expect(maleTab).toBeVisible();
  await expect(femaleTab).toBeVisible();

  await femaleTab.click();

  await expectSearchParams(page, { gender: "F" });
  await expect(femaleTab).toHaveAttribute("aria-selected", "true");
  await expect(allTab).toHaveAttribute("aria-selected", "false");

  await allTab.click();

  await expectSearchParams(page, { gender: null });
  await expect(allTab).toHaveAttribute("aria-selected", "true");
});

test("displays runners and race statistics", async ({ page }) => {
  await page.goto(RACE_URL);

  const panel = page.getByRole("tabpanel");

  for (const heading of [
    "Coureurs",
    "Catégories d'âge",
    "Pays",
    "Partants / non-partants",
    "Hommes/femmes par catégorie",
    "Course",
    "Tours cumulés à chaque heure",
    "Vitesse moyenne des coureurs au cours du temps",
    "Distance cumulée",
  ]) {
    await expect(panel.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  }

  await expect(panel.getByText("Vitesse moyenne globale : 6,33 km/h")).toBeVisible();
  // Thousands separator is a narrow no-break space in French locale
  await expect(panel.getByText(/^Distance cumulée de tous les coureurs : 22\s866,48 km$/)).toBeVisible();

  await expect(panel.locator("canvas")).toHaveCount(7);
});

test("hides race statistics for a basic ranking race", async ({ page }) => {
  await page.goto(BASIC_RANKING_RACE_URL);

  const panel = page.getByRole("tabpanel");

  await expect(panel.getByRole("heading", { name: "Statistiques de la course 24 heures - Solo" })).toBeVisible();
  await expect(panel.getByRole("tab", { name: "Tous (44)" })).toBeVisible();

  await expect(panel.getByRole("heading", { name: "Catégories d'âge" })).toBeVisible();
  await expect(panel.getByRole("heading", { name: "Pays" })).toBeVisible();
  await expect(panel.getByRole("heading", { name: "Hommes/femmes par catégorie" })).toBeVisible();

  await expect(panel.getByRole("heading", { name: "Partants / non-partants" })).toHaveCount(0);
  await expect(panel.getByRole("heading", { name: "Course", exact: true })).toHaveCount(0);
  await expect(panel.getByText("Vitesse moyenne globale")).toHaveCount(0);

  await expect(panel.locator("canvas")).toHaveCount(3);
});

test("average speed chart mode is kept in URL", async ({ page }) => {
  await page.goto(RACE_URL);

  const panel = page.getByRole("tabpanel");

  const mixedTab = panel.getByRole("tab", { name: "Tous", exact: true });
  const categoryTab = panel.getByRole("tab", { name: "Par catégorie" });
  const genderTab = panel.getByRole("tab", { name: "Par sexe" });

  await expect(mixedTab).toHaveAttribute("aria-selected", "true");

  await categoryTab.click();

  await expectSearchParams(page, { avgSpeedChart: "category" });
  await expect(categoryTab).toHaveAttribute("aria-selected", "true");

  await genderTab.click();

  await expectSearchParams(page, { avgSpeedChart: "gender" });

  await page.reload();

  await expect(genderTab).toHaveAttribute("aria-selected", "true");

  await mixedTab.click();

  await expectSearchParams(page, { avgSpeedChart: null });
});
