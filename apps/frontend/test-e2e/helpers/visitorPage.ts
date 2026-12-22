import type { Browser, Page } from "@playwright/test";

/**
 * Opens a page in a separate context, not logged in and wide enough to display the full ranking table
 */
export async function openVisitorPage(browser: Browser): Promise<Page> {
  const context = await browser.newContext({
    storageState: { cookies: [], origins: [] },
    viewport: { width: 1440, height: 900 },
  });

  return await context.newPage();
}
