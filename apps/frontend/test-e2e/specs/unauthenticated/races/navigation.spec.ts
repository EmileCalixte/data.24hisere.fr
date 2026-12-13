import { expect, test } from "@playwright/test";
import { expectSearchParams } from "../../../helpers/searchParams";

test("first edition and race are selected by default", async ({ page }) => {
  await page.goto("/races");

  await expectSearchParams(page, { tab: "ranking", edition: "8", race: "21" });
  await expect(page.getByLabel(/^Édition/)).toHaveValue("8");
  await expect(page.getByLabel(/^Course/)).toHaveValue("21");
  await expect(page).toHaveTitle(/^Championnats de France de 24 heures \(2026 - 8ème édition/);
  await expect(
    page.getByRole("heading", { name: "Classement de la course Championnats de France de 24 heures" }),
  ).toBeVisible();
});

test("selecting another edition selects its first race", async ({ page }) => {
  await page.goto("/races");
  await expectSearchParams(page, { edition: "8", race: "21" });

  await page.getByLabel(/^Édition/).selectOption({ label: "2023 - 5ème édition" });

  await expectSearchParams(page, { edition: "5", race: "9" });
  await expect(page.getByLabel(/^Course/)).toHaveValue("9");
  await expect(page.getByRole("heading", { name: "Classement de la course 24 heures" })).toBeVisible();
  await expect(page).toHaveTitle(/^24 heures \(2023 - 5ème édition\)/);

  await page.getByLabel(/^Course/).selectOption({ label: "6 heures" });

  await expectSearchParams(page, { edition: "5", race: "11" });
  await expect(page.getByRole("heading", { name: "Classement de la course 6 heures" })).toBeVisible();
});

test("direct link opens the requested edition, race and tab", async ({ page }) => {
  await page.goto("/races?edition=5&race=11&tab=stats");

  await expect(page.getByLabel(/^Édition/)).toHaveValue("5");
  await expect(page.getByLabel(/^Course/)).toHaveValue("11");
  await expect(page.getByRole("tab", { name: "Statistiques" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { name: "Statistiques de la course 6 heures" })).toBeVisible();
  await expectSearchParams(page, { edition: "5", race: "11", tab: "stats" });
});

test("invalid tab falls back to ranking", async ({ page }) => {
  await page.goto("/races?edition=5&race=11&tab=foo");

  await expectSearchParams(page, { edition: "5", race: "11", tab: "ranking" });
  await expect(page.getByRole("heading", { name: "Classement de la course 6 heures" })).toBeVisible();
});

test("unknown route redirects to races page", async ({ page }) => {
  await page.goto("/unknown-route");

  await expect(page).toHaveURL(/\/races\?/);
  await expectSearchParams(page, { tab: "ranking", edition: "8", race: "21" });
});

test.describe("basic ranking race", () => {
  // Wide enough to display the full ranking table instead of the responsive one
  test.use({ viewport: { width: 1440, height: 900 } });

  test("hides advanced tabs, columns and time mode", async ({ page }) => {
    await page.goto("/races?edition=1&race=1&tab=ranking");

    await expect(page.getByRole("heading", { name: "Classement de la course 24 heures - Solo" })).toBeVisible();

    await expect(page.getByRole("tab", { name: "Classement" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Statistiques" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "100 km" })).toHaveCount(0);
    await expect(page.getByRole("tab", { name: "Meilleurs tours" })).toHaveCount(0);

    await expect(page.getByRole("columnheader", { name: "Distance" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Nb. tours" })).toHaveCount(0);
    await expect(page.getByRole("columnheader", { name: "Dernier passage" })).toHaveCount(0);
    await expect(page.getByRole("columnheader", { name: "Écart 1er" })).toHaveCount(0);

    await expect(page.getByText("Classement final")).toHaveCount(0);
    await expect(page.getByText("Au temps de course")).toHaveCount(0);
  });

  test("falls back to ranking when requesting an unavailable tab", async ({ page }) => {
    await page.goto("/races?edition=1&race=1&tab=split100");

    await expectSearchParams(page, { edition: "1", race: "1", tab: "ranking" });
    await expect(page.getByRole("heading", { name: "Classement de la course 24 heures - Solo" })).toBeVisible();
  });
});
