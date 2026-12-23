import { expect, test } from "@playwright/test";
import { expectSearchParams } from "../../../helpers/searchParams";

test("no runner selected by default", async ({ page }) => {
  await page.goto("/runner-details");

  await expect(page.getByText("Sélectionnez un coureur ci-dessus pour consulter ses détails.")).toBeVisible();
  await expect(page).toHaveTitle(/^Détails coureur - /);

  const runnerSelect = page.getByLabel(/^Coureur/);
  await expect(runnerSelect.locator("option").nth(1)).toHaveText("ADAM Claudien");
  await expect(runnerSelect.locator("option").nth(2)).toHaveText("ADAM Fulgence");
  await expect(runnerSelect.locator("option").nth(3)).toHaveText("ALAIMO Spartaco");

  await expect(page).toHaveURL(/\/runner-details$/);
});

test("selecting a runner opens their details", async ({ page }) => {
  await page.goto("/runner-details");

  await page.getByLabel(/^Coureur/).selectOption({ label: "PHILIPPE Césaire" });

  await expect(page).toHaveURL(/\/runner-details\/582\?/);
  await expectSearchParams(page, { race: "21", tab: "stats" });
  await expect(page).toHaveTitle(/^Détails coureur Césaire Philippe - /);
  await expect(page.getByRole("heading", { level: 2, name: /PHILIPPE Césaire/ })).toBeVisible();
  await expect(
    page.getByText("2026 - 8ème édition (Championnats de France) – Championnats de France de 24 heures"),
  ).toBeVisible();
  await expect(page.getByText("Dossard n° ")).toBeVisible();
  await expect(page.getByRole("tab", { name: "Statistiques détaillées" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByText("Sélectionnez un coureur ci-dessus pour consulter ses détails.")).toHaveCount(0);
});

test("unknown runner redirects to the runner selection", async ({ page }) => {
  await page.goto("/runner-details/999999");

  await expect(page).toHaveURL(/\/runner-details$/);
  await expect(page.getByText("Sélectionnez un coureur ci-dessus pour consulter ses détails.")).toBeVisible();
});

test("race the runner did not take part in is replaced by their first race", async ({ page }) => {
  await page.goto("/runner-details/582?race=1");

  await expectSearchParams(page, { race: "21", tab: "stats" });
  await expect(page.getByRole("heading", { level: 2, name: /PHILIPPE Césaire/ })).toBeVisible();
});

test("runner with several races can switch race", async ({ page }) => {
  await page.goto("/runner-details/79");

  await expectSearchParams(page, { race: "22", tab: "stats" });

  const raceSelect = page.getByLabel(/^Course/);
  await expect(raceSelect).toHaveValue("22");
  await expect(raceSelect.locator("option:not([value='_placeholder'])")).toHaveText([
    "2026 - 8ème édition (Championnats de France) – 24 heures open",
    "2025 - 7ème édition – 24 heures",
    "2024 - 6ème édition – 24 heures",
    "2023 - 5ème édition – 24 heures",
    "2022 - 4ème édition – 24 heures - Solo",
    "2019 - 3ème édition – 24 heures - Solo",
    "2018 - 2ème édition – 24 heures - Solo",
    "2017 - 1ère édition – 24 heures - Solo",
  ]);
  await expect(page.getByText("Dossard n° 568")).toBeVisible();

  await raceSelect.selectOption({ label: "2025 - 7ème édition – 24 heures" });

  await expectSearchParams(page, { race: "17", tab: "stats" });
  await expect(page.getByText("Dossard n° 29")).toBeVisible();
});

test("going back to the previous runner restores the selected race", async ({ page }) => {
  await page.goto("/runner-details/79?race=17&tab=split");
  await expect(page.getByText("Dossard n° 29")).toBeVisible();

  await page.getByLabel(/^Coureur/).selectOption({ label: "PHILIPPE Césaire" });

  await expect(page).toHaveURL(/\/runner-details\/582\?/);
  await expectSearchParams(page, { race: "21", tab: "split" });
  await expect(page.getByRole("heading", { level: 2, name: /PHILIPPE Césaire/ })).toBeVisible();

  await page.goBack();

  await expect(page).toHaveURL(/\/runner-details\/79\?/);
  await expect(page.getByText("Dossard n° 29")).toBeVisible();
  await expectSearchParams(page, { race: "17", tab: "split" });
});

test("basic ranking race shows stats without tabs nor lap details", async ({ page }) => {
  await page.goto("/runner-details/79?race=1&tab=split");

  await expectSearchParams(page, { race: "1", tab: "stats" });
  await expect(page.getByText("Dossard n° 33")).toBeVisible();
  await expect(page.getByText(/^Distance totale\s:\s151,557 km$/)).toBeVisible();

  await expect(page.getByRole("tab")).toHaveCount(0);
  await expect(page.getByText(/^Nombre de tours\s:/)).toHaveCount(0);
  await expect(page.getByText("Tour le plus rapide")).toHaveCount(0);
  await expect(page.getByText("Détails des tours")).toHaveCount(0);
});

test("ranking link opens the race ranking", async ({ page }) => {
  await page.goto("/runner-details/582?race=21");

  await page.getByRole("link", { name: "Cliquez ici pour voir le classement complet" }).click();

  await expect(page).toHaveURL(/\/races\?/);
  await expectSearchParams(page, { edition: "8", race: "21", tab: "ranking" });
});
