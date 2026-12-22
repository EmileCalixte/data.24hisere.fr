import { expect, test } from "@playwright/test";

const adminPages = [
  { link: "Éditions", url: "/admin/editions", heading: "Éditions" },
  { link: "Courses", url: "/admin/races", heading: "Courses" },
  { link: "Coureurs", url: "/admin/runners", heading: "Coureurs" },
  { link: "Catégories personnalisées", url: "/admin/custom-runner-categories", heading: "Catégories personnalisées" },
  { link: "Import de passages", url: "/admin/passage-import-rules", heading: "Règles d'import de passages" },
  { link: "Désactivation de l'accès à l'application", url: "/admin/disabled-app", heading: "Accès à l'application" },
  {
    link: "Message d'information global",
    url: "/admin/global-information-message",
    heading: "Message d'information global",
  },
];

for (const adminPage of adminPages) {
  test(`admin menu link "${adminPage.link}" opens its page`, async ({ page }) => {
    await page.goto("/about");

    await page
      .getByRole("navigation")
      .getByRole("link", { name: adminPage.link, exact: true })
      .and(page.locator(`[href="${adminPage.url}"]`))
      .click();

    await expect(page).toHaveURL(adminPage.url);
    await expect(page.getByRole("heading", { level: 1, name: new RegExp(`^${adminPage.heading}`) })).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(`^${adminPage.heading} - `));
  });
}

test("unknown admin route redirects to editions", async ({ page }) => {
  await page.goto("/admin/unknown");

  await expect(page).toHaveURL("/admin/editions");
});
