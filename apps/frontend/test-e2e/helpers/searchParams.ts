import { expect, type Page } from "@playwright/test";

/**
 * Waits until the page URL has the expected search params. Only the given keys are checked, `null` meaning absent.
 */
export async function expectSearchParams(page: Page, expectedParams: Record<string, string | null>): Promise<void> {
  await expect
    .poll(() => {
      const searchParams = new URL(page.url()).searchParams;

      return Object.fromEntries(Object.keys(expectedParams).map((key) => [key, searchParams.get(key)]));
    })
    .toEqual(expectedParams);
}
