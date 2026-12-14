import { expect, test } from "@playwright/test";
import { expectSearchParams } from "../../../helpers/searchParams";

const RUNNER_URL = "/runner-details/79?race=22&tab=stats";

const CHECKBOXES = [
  { label: "Vitesse à chaque tour", param: "showLapSpeed" },
  { label: "Vitesse moyenne à chaque heure", param: "showHourSpeed" },
  { label: "Vitesse moyenne générale", param: "showAvgSpeed" },
  { label: "Évolution de la vitesse moyenne", param: "showAvgSpeedEvolution" },
];

test("all speed chart elements are shown by default", async ({ page }) => {
  await page.goto(RUNNER_URL);

  await expect(page.getByRole("heading", { level: 3, name: "Vitesse" })).toBeVisible();

  for (const { label } of CHECKBOXES) {
    await expect(page.getByRole("checkbox", { name: label })).toBeChecked();
  }
});

for (const { label, param } of CHECKBOXES) {
  test(`"${label}" can be hidden and the choice is kept after reload`, async ({ page }) => {
    await page.goto(RUNNER_URL);

    const checkbox = page.getByRole("checkbox", { name: label });
    await checkbox.click();

    await expect(checkbox).not.toBeChecked();
    await expectSearchParams(page, { [param]: "false" });

    await page.reload();

    await expect(checkbox).not.toBeChecked();

    await checkbox.click();

    await expect(checkbox).toBeChecked();
    await expectSearchParams(page, { [param]: null });
  });
}
