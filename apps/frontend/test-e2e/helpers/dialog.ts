import type { Page } from "@playwright/test";

/**
 * Must be called before the action opening the confirmation. The returned promise resolves with its message.
 */
export async function answerNextConfirm(page: Page, answer: "accept" | "dismiss"): Promise<string> {
  const dialog = await page.waitForEvent("dialog");
  const message = dialog.message();

  await dialog[answer]();

  return message;
}
