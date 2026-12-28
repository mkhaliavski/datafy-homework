import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';
import { leaveTab, returnToTab, skipRetriesUntilVisible } from './helpers.ts';

const TOTAL_VOLUMES = '**/api/stats/total-volumes';
const NEEDS_REVIEW = '**/api/stats/needs-review';

function findCard(page: Page, title: string) {
  // The innermost element around the title is the card itself.
  const root = page
    .getByRole('main')
    .locator('div', { has: page.getByRole('heading', { name: title, exact: true }) })
    .last();
  return {
    root,
    number: (value: number) => root.getByText(String(value), { exact: true }),
    skeleton: root.locator('.animate-skeleton'),
    error: root.getByText("Couldn't load"),
    retry: root.getByRole('button', { name: 'Retry' }),
  };
}

function findCards(page: Page) {
  return { total: findCard(page, 'Total volumes'), needsReview: findCard(page, 'Needs review') };
}

/** Holds every answer of one endpoint until `release` is called. */
async function delayAnswers(page: Page, url: string, json?: unknown) {
  const { promise, resolve: release } = Promise.withResolvers<void>();
  await page.route(url, async (route) => {
    await promise;
    await (json === undefined ? route.continue() : route.fulfill({ json }));
  });
  return release;
}

/** Makes one endpoint answer 500, and counts the attempts. */
async function failAnswers(page: Page, url: string) {
  const attempts = { count: 0 };
  await page.route(url, async (route) => {
    attempts.count += 1;
    await route.fulfill({ status: 500, json: {} });
  });
  return attempts;
}

test("The cards show the account's totals", async ({ page }) => {
  await page.goto('/fleet');

  const { total, needsReview } = findCards(page);
  await expect(total.root).toHaveText('Total volumesAll volumes in account12');
  await expect(needsReview.root).toHaveText('Needs reviewVolumes without a saved review10');
});

test('The cards stay compact in a wide window', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/fleet');
  const { total, needsReview } = findCards(page);
  await expect(total.number(12)).toBeVisible();

  async function measure() {
    const [left, right] = await Promise.all([total.root.boundingBox(), needsReview.root.boundingBox()]);
    if (!left || !right) throw new Error('A card is not on screen');
    expect(right.y).toBe(left.y);
    expect(right.x).toBeGreaterThan(left.x + left.width);
    expect(right.width).toBeCloseTo(left.width);
    return left.width;
  }

  expect(await measure()).toBeCloseTo(320);
  await page.setViewportSize({ width: 800, height: 900 });
  expect(await measure()).toBeLessThan(320);
});

test.describe('with no volumes', () => {
  test.use({ volumes: [] });

  test('An empty account shows zeros', async ({ page }) => {
    await page.goto('/fleet');

    const { total, needsReview } = findCards(page);
    await expect(total.number(0)).toBeVisible();
    await expect(needsReview.number(0)).toBeVisible();
  });
});

test('A card shows a skeleton until its number arrives', async ({ page }) => {
  const release = await delayAnswers(page, NEEDS_REVIEW);
  await page.goto('/fleet');

  const { total, needsReview } = findCards(page);
  await expect(total.number(12)).toBeVisible();
  await expect(needsReview.skeleton).toBeVisible();
  await expect(needsReview.root).toHaveText('Needs reviewVolumes without a saved review');

  release();
  await expect(needsReview.number(10)).toBeVisible();
  await expect(needsReview.skeleton).toHaveCount(0);
});

test('One card fails and recovers', async ({ page }) => {
  await page.clock.install();
  const attempts = await failAnswers(page, NEEDS_REVIEW);
  await page.goto('/fleet');

  const { total, needsReview } = findCards(page);
  await expect.poll(() => attempts.count).toBe(2);
  await expect(needsReview.skeleton).toBeVisible();
  await expect(needsReview.error).toHaveCount(0);

  await skipRetriesUntilVisible(page, needsReview.error);
  expect(attempts.count).toBe(4);
  await expect(needsReview.root).toHaveText(
    "Needs reviewVolumes without a saved reviewCouldn't loadRetry",
  );
  await expect(total.number(12)).toBeVisible();

  await page.unroute(NEEDS_REVIEW);
  const release = await delayAnswers(page, NEEDS_REVIEW);
  await needsReview.retry.click();
  await expect(needsReview.skeleton).toBeVisible();
  await expect(needsReview.error).toHaveCount(0);

  release();
  await expect(needsReview.number(10)).toBeVisible();
});

test('Returning to the tab refreshes the cards silently', async ({ page }) => {
  await page.goto('/fleet');
  const { total, needsReview } = findCards(page);
  await expect(total.number(12)).toBeVisible();
  await expect(needsReview.number(10)).toBeVisible();

  await leaveTab(page);
  const release = await delayAnswers(page, NEEDS_REVIEW, { count: 9 });
  const refreshes = Promise.all([page.waitForRequest(TOTAL_VOLUMES), page.waitForRequest(NEEDS_REVIEW)]);
  await returnToTab(page);
  await refreshes;
  await expect(needsReview.number(10)).toBeVisible();
  await expect(needsReview.skeleton).toHaveCount(0);

  release();
  await expect(needsReview.number(9)).toBeVisible();
});

test('A failed refresh replaces the number with the error', async ({ page }) => {
  await page.clock.install();
  await page.goto('/fleet');
  const { total, needsReview } = findCards(page);
  await expect(total.number(12)).toBeVisible();
  await expect(needsReview.number(10)).toBeVisible();

  await leaveTab(page);
  const attempts = await failAnswers(page, TOTAL_VOLUMES);
  await returnToTab(page);
  await expect.poll(() => attempts.count).toBe(2);
  await expect(total.number(12)).toBeVisible();
  await expect(total.skeleton).toHaveCount(0);

  await skipRetriesUntilVisible(page, total.error);
  expect(attempts.count).toBe(4);
  await expect(total.retry).toBeVisible();
  await expect(total.number(12)).toHaveCount(0);
  await expect(needsReview.number(10)).toBeVisible();

  // Older data exists here, unlike after a failed first load, and must not come back early.
  await page.unroute(TOTAL_VOLUMES);
  const release = await delayAnswers(page, TOTAL_VOLUMES);
  await total.retry.click();
  await expect(total.skeleton).toBeVisible();
  await expect(total.error).toHaveCount(0);

  release();
  await expect(total.number(12)).toBeVisible();
});

test('A crash stays inside its card', async ({ page }) => {
  await page.route(TOTAL_VOLUMES, (route) => route.fulfill({ json: null }));
  await page.goto('/fleet');

  const { total, needsReview } = findCards(page);
  const crash = page.getByRole('alert');
  await expect(crash).toHaveText('Something went wrongRetry');
  await expect(needsReview.number(10)).toBeVisible();

  await page.unroute(TOTAL_VOLUMES);
  const release = await delayAnswers(page, TOTAL_VOLUMES);
  await crash.getByRole('button', { name: 'Retry' }).click();
  await expect(total.skeleton).toBeVisible();
  await expect(crash).toHaveCount(0);

  release();
  await expect(total.number(12)).toBeVisible();
});
