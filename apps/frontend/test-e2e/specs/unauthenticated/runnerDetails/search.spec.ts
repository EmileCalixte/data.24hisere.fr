import { expect, type Locator, type Page, test } from "@playwright/test";
import { expectSearchParams } from "../../../helpers/searchParams";

const SEARCH_URL = "/runner-details/search";

function getResults(page: Page): Locator {
  return page.getByRole("main").getByRole("listitem");
}

function getResultNames(page: Page): Locator {
  return getResults(page).locator("strong");
}

test("search page is reachable from the runner details page", async ({ page }) => {
  await page.goto("/runner-details");

  await page.getByRole("link", { name: "Rechercher un coureur" }).click();

  await expect(page).toHaveURL(/\/runner-details\/search$/);
  await expect(page).toHaveTitle(/^Rechercher un coureur - /);
  await expect(page.getByLabel("Nom et/ou prénom")).toBeFocused();
  await expect(page.getByRole("button", { name: "Rechercher" })).toBeDisabled();
});

test("searching a name lists the matching runners sorted by name", async ({ page }) => {
  await page.goto(SEARCH_URL);

  await page.getByLabel("Nom et/ou prénom").fill("philippe");
  await page.getByRole("button", { name: "Rechercher" }).click();

  await expectSearchParams(page, { search: "philippe" });
  await expect(getResultNames(page)).toHaveText([
    "MARTIN Philippe",
    "PHILIPPE Anastase",
    "PHILIPPE Césaire",
    "PHILIPPE Dimitri",
    "PHILIPPE Dorian",
    "PHILIPPE Matthieu",
  ]);

  const firstResult = getResults(page).first();
  await expect(firstResult).toContainText("1947");
  await expect(firstResult).toContainText("2 courses");
  await expect(firstResult.getByRole("link")).toHaveAttribute("href", "/runner-details/288");
});

test("search ignores accents and accepts first name then last name", async ({ page }) => {
  await page.goto(SEARCH_URL);

  await page.getByLabel("Nom et/ou prénom").fill("cesaire philippe");
  await page.getByRole("button", { name: "Rechercher" }).click();

  await expectSearchParams(page, { search: "cesaire philippe" });
  await expect(getResultNames(page)).toHaveText(["PHILIPPE Césaire"]);
  await expect(getResults(page)).toContainText("1973");
  await expect(getResults(page)).toContainText("1 course");

  await getResults(page).getByRole("link").click();

  await expect(page).toHaveURL(/\/runner-details\/582\?/);
  await expectSearchParams(page, { race: "21", tab: "stats" });
});

test("search can be submitted with Enter and is trimmed", async ({ page }) => {
  await page.goto(SEARCH_URL);

  await page.getByLabel("Nom et/ou prénom").fill("  dumont  ");
  await page.getByLabel("Nom et/ou prénom").press("Enter");

  await expectSearchParams(page, { search: "dumont" });
  await expect(getResultNames(page)).toHaveText([
    "DUMONT Ameline",
    "DUMONT Astérie",
    "DUMONT Céline",
    "DUMONT Melchior",
  ]);
  await expect(getResults(page).nth(2)).toContainText("8 courses");
});

test("search without result shows a message", async ({ page }) => {
  await page.goto(SEARCH_URL);

  await page.getByLabel("Nom et/ou prénom").fill("zzzz");
  await page.getByRole("button", { name: "Rechercher" }).click();

  await expectSearchParams(page, { search: "zzzz" });
  await expect(page.getByText("Aucun coureur trouvé. Essayez de modifier votre recherche.")).toBeVisible();
  await expect(getResults(page)).toHaveCount(0);
});

test("direct link fills the search field and shows the results", async ({ page }) => {
  await page.goto(`${SEARCH_URL}?search=philippe`);

  await expect(page.getByLabel("Nom et/ou prénom")).toHaveValue("philippe");
  await expect(getResultNames(page)).toHaveCount(6);
});
