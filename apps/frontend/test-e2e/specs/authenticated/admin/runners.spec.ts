import { expect, test } from "@playwright/test";
import { E2E_PREFIX } from "../../../helpers/adminData";
import { expectErrorToast } from "../../../helpers/toast";

test("runners list displays all runners sorted by name", async ({ page }) => {
  await page.goto("/admin/runners");

  const runnerRows = page
    .getByRole("main")
    .getByRole("row")
    .filter({ has: page.getByRole("cell"), hasNotText: E2E_PREFIX });

  await expect(runnerRows).toHaveCount(676);
  await expect(runnerRows.first().getByRole("cell").nth(1)).toHaveText("ADAM Claudien");
  await expect(runnerRows.nth(1).getByRole("cell").nth(1)).toHaveText("ADAM Fulgence");
});

test("runners list can be searched by name", async ({ page }) => {
  await page.goto("/admin/runners");

  const runnerRows = page
    .getByRole("main")
    .getByRole("row")
    .filter({ has: page.getByRole("cell"), hasNotText: E2E_PREFIX });
  await expect(runnerRows).toHaveCount(676);

  await page.getByLabel("Rechercher").fill("dumont");

  await expect(runnerRows).toHaveCount(4);
  await expect(runnerRows.locator("td:nth-child(2)")).toHaveText([
    "DUMONT Ameline",
    "DUMONT Astérie",
    "DUMONT Céline",
    "DUMONT Melchior",
  ]);

  await expect(runnerRows.filter({ hasText: "DUMONT Céline" }).getByRole("cell")).toHaveText([
    "79",
    "DUMONT Céline",
    "1950",
    "2044492",
    "Oui",
    "8",
    "Détails",
  ]);
  await expect(runnerRows.filter({ hasText: "DUMONT Astérie" }).getByRole("cell").nth(3)).toHaveText("Non");

  await page.getByLabel("Rechercher").fill("aucun coureur ne s'appelle comme ça");

  await expect(page.getByText("Aucun coureur")).toBeVisible();
  await expect(runnerRows).toHaveCount(0);
});

test("clicking a runner opens its details", async ({ page }) => {
  await page.goto("/admin/runners");

  await page
    .getByRole("row")
    .filter({ hasText: "DUMONT Céline" })
    .getByRole("link", { name: "Détails", exact: true })
    .click();

  await expect(page).toHaveURL("/admin/runners/79");
  await expect(page).toHaveTitle(/^Détails du coureur Céline Dumont - /);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Détails du coureur Céline Dumont");
});

test("runner details display the runner form", async ({ page }) => {
  await page.goto("/admin/runners/79");

  await expect(page.getByLabel("Prénom")).toHaveValue("Céline");
  await expect(page.getByLabel("Nom de famille")).toHaveValue("Dumont");
  await expect(page.getByLabel("Année de naissance")).toHaveValue("1950");
  await expect(page.getByLabel("Pays")).toHaveValue("FRA");
  await expect(page.getByLabel("Femme")).toBeChecked();
  await expect(page.getByLabel("Homme")).not.toBeChecked();
  await expect(page.getByLabel("Identifiant DUV")).toHaveValue("2044492");
  await expect(page.getByLabel("Visible publiquement")).toBeChecked();
  await expect(page.getByRole("button", { name: "Enregistrer" })).toBeDisabled();
});

test("runner details display the runner participations", async ({ page }) => {
  await page.goto("/admin/runners/79");

  const participationRows = page
    .getByRole("main")
    .getByRole("row")
    .filter({ has: page.getByRole("cell") });

  await expect(participationRows).toHaveCount(8);
  await expect(participationRows.first().getByRole("cell")).toHaveText([
    "2026 - 8ème édition (Championnats de France)",
    "24 heures open",
    "568",
    "Non",
    "Détails",
  ]);
  await expect(participationRows.last().getByRole("cell")).toHaveText([
    "2017 - 1ère édition",
    "24 heures - Solo",
    "33",
    "Non",
    "Détails",
  ]);
});

test("clicking a runner participation opens its details", async ({ page }) => {
  await page.goto("/admin/runners/79");

  await page
    .getByRole("row")
    .filter({ hasText: "24 heures open" })
    .getByRole("link", { name: "Détails", exact: true })
    .click();

  await expect(page).toHaveURL("/admin/races/22/runners/79");
});

test("unknown runner redirects to the runners list", async ({ page }) => {
  await page.goto("/admin/runners/999999");

  await expect(page).toHaveURL("/admin/runners");
  await expectErrorToast(page, "Ce coureur n'existe pas.");
});
