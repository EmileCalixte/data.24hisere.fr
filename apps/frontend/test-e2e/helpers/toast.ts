import { expect, type Page } from "@playwright/test";

export async function expectSuccessToast(page: Page, message: string): Promise<void> {
  await expect(page.locator("#toast-container .toast-success").filter({ hasText: message })).toBeVisible();
}

export async function expectErrorToast(page: Page, message: string): Promise<void> {
  await expect(page.locator("#toast-container .toast-error").filter({ hasText: message })).toBeVisible();
}
