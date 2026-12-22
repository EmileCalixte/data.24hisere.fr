import { expect } from "@playwright/test";
import { test } from "../../../helpers/adminData";
import { answerNextConfirm } from "../../../helpers/dialog";
import { expectSuccessToast } from "../../../helpers/toast";
import { openVisitorPage } from "../../../helpers/visitorPage";

test("an edition is only visible to visitors when it is public", async ({ page, browser, adminData }) => {
  const edition = await adminData.createEdition();
  const race = await adminData.createRace(edition.id, { isPublic: true });
  const visitorPage = await openVisitorPage(browser);
  const editionSelect = visitorPage.getByLabel(/^Édition/);
  const editionOption = editionSelect.getByRole("option", { name: edition.name });

  await visitorPage.goto("/races");
  await expect(editionSelect).toHaveValue("8");
  await expect(editionOption).toHaveCount(0);

  await page.goto(`/admin/editions/${edition.id}`);
  await page.getByLabel("Visible publiquement").check();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expectSuccessToast(page, "Édition enregistrée.");

  await visitorPage.reload();
  await expect(editionSelect).toHaveValue("8");
  await editionSelect.selectOption({ label: edition.name });
  await expect(visitorPage.getByLabel(/^Course/)).toHaveValue(race.id.toString());

  await page.reload();
  await page.getByLabel("Visible publiquement").uncheck();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expectSuccessToast(page, "Édition enregistrée.");

  await visitorPage.goto("/races");
  await expect(editionSelect).toHaveValue("8");
  await expect(editionOption).toHaveCount(0);
});

test("a race is only visible to visitors when it is public", async ({ page, browser, adminData }) => {
  const edition = await adminData.createEdition(adminData.uniqueName("Edition"), true);
  const publicRace = await adminData.createRace(edition.id, { name: "Course publique", isPublic: true });
  const race = await adminData.createRace(edition.id, { name: "Course privée" });
  const visitorPage = await openVisitorPage(browser);
  const raceSelect = visitorPage.getByLabel(/^Course/);
  const raceOption = raceSelect.getByRole("option", { name: race.name });

  await visitorPage.goto(`/races?edition=${edition.id}&race=${race.id}`);
  await expect(raceSelect).toHaveValue(publicRace.id.toString());
  await expect(raceOption).toHaveCount(0);

  await page.goto(`/admin/races/${race.id}`);
  await page.getByLabel("Visible publiquement").check();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expectSuccessToast(page, "Course enregistrée.");

  await visitorPage.goto(`/races?edition=${edition.id}&race=${race.id}`);
  await expect(raceSelect).toHaveValue(race.id.toString());

  await page.reload();
  await page.getByLabel("Visible publiquement").uncheck();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expectSuccessToast(page, "Course enregistrée.");

  await visitorPage.goto(`/races?edition=${edition.id}&race=${race.id}`);
  await expect(raceSelect).toHaveValue(publicRace.id.toString());
  await expect(raceOption).toHaveCount(0);
});

test("a public race without runners is displayed without error", async ({ browser, adminData }) => {
  const edition = await adminData.createEdition(adminData.uniqueName("Edition"), true);
  const race = await adminData.createRace(edition.id, { isPublic: true });
  const visitorPage = await openVisitorPage(browser);

  const runnersResponsePromise = visitorPage.waitForResponse((response) =>
    response.url().endsWith(`/races/${race.id}/runners`),
  );
  await visitorPage.goto(`/races?edition=${edition.id}&race=${race.id}`);

  expect((await runnersResponsePromise).status()).toBe(200);
  await expect(visitorPage.getByRole("heading", { name: `Classement de la course ${race.name}` })).toBeVisible();
  await expect(visitorPage.locator("#toast-container .toast-error")).toHaveCount(0);
});

test("a runner is only visible to visitors when they are public", async ({ page, browser, adminData }) => {
  const edition = await adminData.createEdition(adminData.uniqueName("Edition"), true);
  const race = await adminData.createRace(edition.id, { isPublic: true });
  const publicRunner = await adminData.createRunner({ firstname: "Alix" });
  const runner = await adminData.createRunner({ firstname: "Camille", isPublic: false });
  await adminData.addParticipant(race.id, publicRunner.id, 1);
  await adminData.addParticipant(race.id, runner.id, 2);
  const visitorPage = await openVisitorPage(browser);
  const rankingRows = visitorPage.locator("#ranking-table tbody tr");

  await visitorPage.goto(`/races?edition=${edition.id}&race=${race.id}`);
  await expect(rankingRows).toHaveCount(1);
  await expect(rankingRows).toContainText("Alix");

  await page.goto(`/admin/runners/${runner.id}`);
  await page.getByLabel("Visible publiquement").check();
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await expectSuccessToast(page, "Coureur enregistré.");

  await visitorPage.reload();
  await expect(rankingRows).toHaveCount(2);
  await expect(rankingRows.filter({ hasText: "Camille" })).toHaveCount(1);
});

test("a hidden passage is ignored in the public ranking", async ({ page, browser, adminData }) => {
  const edition = await adminData.createEdition(adminData.uniqueName("Edition"), true);
  const race = await adminData.createRace(edition.id, { isPublic: true, initialDistance: "100", lapDistance: "1000" });
  const runner = await adminData.createRunner();
  await adminData.addParticipant(race.id, runner.id, 1);
  await adminData.createPassage(race, runner.id, 10 * 60);
  await adminData.createPassage(race, runner.id, 20 * 60);
  const visitorPage = await openVisitorPage(browser);
  const rankingRow = visitorPage.locator("#ranking-table tbody tr");

  await visitorPage.goto(`/races?edition=${edition.id}&race=${race.id}`);
  await expect(rankingRow).toContainText("1,100 km");

  await page.goto(`/admin/races/${race.id}/runners/${runner.id}`);
  const confirmPromise = answerNextConfirm(page, "accept");
  await page.getByRole("row").filter({ hasText: "00:20:00" }).getByRole("button", { name: "Masquer" }).click();
  expect(await confirmPromise).toContain("masquer le passage");
  await expectSuccessToast(page, "Passage enregistré.");

  await visitorPage.reload();
  await expect(rankingRow).toContainText("0,100 km");
});
