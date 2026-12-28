import { expect, type Locator, type Page } from '@playwright/test';

async function setTabVisibility(page: Page, state: DocumentVisibilityState): Promise<void> {
  await page.evaluate((value) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value });
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
  }, state);
}

/** Playwright's tabs always count as visible, so leaving one is simulated in the page. */
export async function leaveTab(page: Page): Promise<void> {
  await setTabVisibility(page, 'hidden');
}

export async function returnToTab(page: Page): Promise<void> {
  await setTabVisibility(page, 'visible');
}

/**
 * Moves the page's clock past the pauses between automatic retries until `result` appears. Needs
 * `page.clock.install()` before the page opens.
 */
export async function skipRetriesUntilVisible(page: Page, result: Locator): Promise<void> {
  await expect(async () => {
    await page.clock.runFor(1000);
    await expect(result).toBeVisible({ timeout: 50 });
  }).toPass();
}
