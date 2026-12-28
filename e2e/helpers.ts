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

/** Holds every answer of one endpoint until `release` is called. */
export async function delayAnswers(page: Page, url: string | RegExp, json?: unknown) {
  const { promise, resolve: release } = Promise.withResolvers<void>();
  await page.route(url, async (route) => {
    await promise;
    await (json === undefined ? route.continue() : route.fulfill({ json }));
  });
  return release;
}

/** Makes one endpoint answer 500, and counts the attempts. */
export async function failAnswers(page: Page, url: string | RegExp) {
  const attempts = { count: 0 };
  await page.route(url, async (route) => {
    attempts.count += 1;
    await route.fulfill({ status: 500, json: {} });
  });
  return attempts;
}

export async function getBox(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error('The element is not on screen');
  return box;
}

/** Presses Tab until `target` has the focus. */
export async function tabTo(page: Page, target: Locator) {
  await expect(async () => {
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused({ timeout: 50 });
  }).toPass({ intervals: [0] });
}
