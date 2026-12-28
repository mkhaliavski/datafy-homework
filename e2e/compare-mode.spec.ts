import type { Page } from '@playwright/test';
import { TEST_NOW, testVolumes } from '../src/server/tests/testVolumes.ts';
import { closeComparison, findCompare, findComparison, REDIS, tickPair, TRAINING } from './comparison.ts';
import { closeDrawer, findLink, LEGACY, openVolume, ORDERS } from './drawer.ts';
import { expect, test } from './fixtures.ts';
import {
  delayAnswers,
  failAnswers,
  getBox,
  leaveTab,
  returnToTab,
  skipRetriesUntilVisible,
  tabTo,
} from './helpers.ts';

const ANY_VIEW = /\/api\/volumes(\?|$)/;
const SUPPORTED = /\/api\/volumes\?eligibility=Supported$/;
const SHARES = [24, 15, 11, 10, 13, 15, 12];

const findDropdown = (page: Page) => page.getByRole('combobox', { name: 'Volume view' });

async function chooseView(page: Page, name: string) {
  await findDropdown(page).click();
  await page.getByRole('option', { name: new RegExp(`^${name}`) }).click();
}

test('Compare mode replaces the button and adds checkboxes', async ({ page }) => {
  await page.goto('/fleet');
  const { start, cancel, submit, count, filters, checkboxes } = findCompare(page);
  await chooseView(page, 'Supported');
  await expect(page.locator('[data-volume-id]')).toHaveCount(4);
  await expect(checkboxes).toHaveCount(0);
  const startBox = await getBox(start);
  const filtersBox = await getBox(filters);
  expect(filtersBox.x - startBox.x - startBox.width).toBeCloseTo(12, 0);

  await start.click();
  await expect(start).toHaveCount(0);
  await expect(count).toHaveText('0 of 2 selected');
  await expect(cancel).toBeFocused();
  await expect(submit).toBeDisabled();
  await expect(filters).toBeVisible();
  await expect(findDropdown(page)).toHaveText('Supported (4)');
  await expect(checkboxes).toHaveCount(4);
  await expect(findCompare(page).ticked).toHaveCount(0);
  await expect(checkboxes.first()).toHaveAccessibleName(`Select ${ORDERS}`);

  await cancel.click();
  await expect(checkboxes).toHaveCount(0);
  await expect(page.getByRole('columnheader')).toHaveCount(7);
  await expect(start).toBeFocused();
});

test('Clicking a row ticks and unticks it', async ({ page }) => {
  await page.goto('/fleet');
  const { start, submit, count, checkbox, ticked, size } = findCompare(page);
  await start.click();
  const readLook = () =>
    page
      .locator('tr', { has: page.locator(`[data-volume-id="${ORDERS}"]`) })
      .locator('td')
      .evaluateAll((cells) =>
        cells.map((cell) => {
          const { backgroundColor, color, fontWeight } = getComputedStyle(cell);
          return [backgroundColor, color, fontWeight];
        }),
      );
  const before = await readLook();
  expect(before).toHaveLength(8);

  await size(ORDERS).click();
  await expect(checkbox(ORDERS)).toBeChecked();
  await expect(checkbox(ORDERS)).toHaveCSS('background-color', 'rgb(13, 32, 98)');
  await expect(checkbox(ORDERS).locator('svg')).toHaveCSS('color', 'rgb(255, 255, 255)');
  expect(await readLook()).toEqual(before);
  await expect(count).toHaveText('1 of 2 selected');

  await checkbox(TRAINING).click();
  await expect(count).toHaveText('2 of 2 selected');
  await expect(submit).toBeEnabled();

  await size(ORDERS).click();
  await expect(ticked).toHaveCount(1);
  await expect(checkbox(TRAINING)).toBeChecked();
  await expect(submit).toBeDisabled();
});

test('Volumes can be ticked by keyboard', async ({ page }) => {
  await page.goto('/fleet');
  const { start, checkbox } = findCompare(page);
  await start.click();
  await tabTo(page, checkbox(ORDERS));
  await expect(checkbox(ORDERS)).toHaveCSS('outline-style', 'solid');

  await page.keyboard.press('Space');
  await expect(checkbox(ORDERS)).toBeChecked();
  await page.keyboard.press('Space');
  await expect(checkbox(ORDERS)).not.toBeChecked();
});

test('The Volume ID and the info icon do not tick a row', async ({ page }) => {
  await page.goto('/fleet');
  const { start, count, checkbox, ticked } = findCompare(page);
  await start.click();
  await checkbox(TRAINING).click();

  await page.getByRole('button', { name: 'About No AutoScaler' }).first().click();
  // Pressing the tooltip itself must not reach the row either.
  await page.getByRole('dialog').getByText('No AutoScaler').click();
  await expect(ticked).toHaveCount(1);
  await page.keyboard.press('Escape');

  await openVolume(page, ORDERS);
  await closeDrawer(page);
  await expect(count).toHaveText('1 of 2 selected');
  await expect(ticked).toHaveCount(1);
  await expect(checkbox(TRAINING)).toBeChecked();
});

test('A third volume cannot be ticked', async ({ page }) => {
  await page.goto('/fleet');
  const { count, checkboxes, checkbox, ticked, size } = findCompare(page);
  await tickPair(page, ORDERS, TRAINING);
  await expect(checkboxes.and(page.locator('[data-disabled]'))).toHaveCount(10);

  await size(REDIS).click();
  await expect(count).toHaveText('2 of 2 selected');
  await expect(checkbox(REDIS)).not.toBeChecked();

  await checkbox(ORDERS).click();
  await size(REDIS).click();
  await expect(ticked).toHaveCount(2);
  await expect(checkbox(TRAINING)).toBeChecked();
  await expect(checkbox(REDIS)).toBeChecked();
});

test('Ticks survive a filter that hides them', async ({ page }) => {
  await page.goto('/fleet');
  const { start, submit, count, checkbox, ticked } = findCompare(page);
  await start.click();
  await checkbox(ORDERS).click();

  await chooseView(page, 'Unsupported');
  await expect(checkbox(LEGACY)).toBeVisible();
  await expect(checkbox(ORDERS)).toHaveCount(0);
  await expect(count).toHaveText('1 of 2 selected');
  await checkbox(LEGACY).click();
  await expect(count).toHaveText('2 of 2 selected');
  await expect(submit).toBeEnabled();

  await chooseView(page, 'All Volumes');
  await expect(ticked).toHaveCount(2);
  await expect(checkbox(ORDERS)).toBeChecked();
  await expect(checkbox(LEGACY)).toBeChecked();
});

test('The volumes are compared in the order they were ticked', async ({ page }) => {
  await page.goto('/fleet');
  await tickPair(page, TRAINING, ORDERS);
  await findCompare(page).submit.click();
  await expect(findComparison(page).left).toContainText(TRAINING);
  await expect(findComparison(page).right).toContainText(ORDERS);
});

test('Closing the Comparison ends Compare mode', async ({ page }) => {
  await page.goto('/fleet');
  const { start, submit, count, checkboxes, ticked } = findCompare(page);
  await tickPair(page, ORDERS, TRAINING);
  await submit.click();
  await expect(findComparison(page).title).toBeVisible();

  await closeComparison(page);
  await expect(checkboxes).toHaveCount(0);
  await expect(start).toBeFocused();

  await start.click();
  await expect(count).toHaveText('0 of 2 selected');
  await expect(ticked).toHaveCount(0);
});

test('Escape does not end Compare mode', async ({ page }) => {
  await page.goto('/fleet');
  const { start, count, checkbox } = findCompare(page);
  await start.click();
  await checkbox(ORDERS).click();
  await page.keyboard.press('Escape');
  await expect(checkbox(ORDERS)).toBeChecked();
  await expect(count).toHaveText('1 of 2 selected');
});

test.describe('Comparing needs a loaded table and two volumes', () => {
  test('while loading and after a failure', async ({ page }) => {
    await page.clock.install();
    const release = await delayAnswers(page, ANY_VIEW);
    await page.goto('/fleet');
    const { start } = findCompare(page);
    await expect(start).toBeDisabled();
    release();
    await expect(start).toBeEnabled();

    await failAnswers(page, ANY_VIEW);
    await page.reload();
    await skipRetriesUntilVisible(page, page.getByText("Couldn't load volumes"));
    await expect(start).toBeDisabled();
  });

  test.describe('with one volume', () => {
    test.use({ volumes: testVolumes(TEST_NOW).slice(0, 1) });
    test('the button is disabled', async ({ page }) => {
      await page.goto('/fleet');
      await expect(findLink(page, ORDERS)).toBeVisible();
      await expect(findCompare(page).start).toBeDisabled();
    });
  });
});

test('Cancelling while the table is loading keeps the focus', async ({ page }) => {
  await page.goto('/fleet');
  const { start, cancel, section } = findCompare(page);
  await start.click();
  await delayAnswers(page, SUPPORTED);
  await chooseView(page, 'Supported');
  await cancel.click();
  await expect(start).toBeDisabled();
  await expect(section).toBeFocused();
});

test('Ticks survive a failed load', async ({ page }) => {
  await page.clock.install();
  await page.goto('/fleet');
  const { start, count, checkbox, checkboxes } = findCompare(page);
  await start.click();
  await checkbox(ORDERS).click();
  await failAnswers(page, SUPPORTED);
  await chooseView(page, 'Supported');
  await skipRetriesUntilVisible(page, page.getByText("Couldn't load volumes"));
  await expect(count).toHaveText('1 of 2 selected');

  await page.unroute(SUPPORTED);
  const release = await delayAnswers(page, SUPPORTED);
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.locator('table .animate-skeleton').first()).toBeVisible();
  release();
  await expect(checkboxes).toHaveCount(4);
  await expect(checkbox(ORDERS)).toBeChecked();
});

test('A silent refresh keeps the ticks', async ({ page }) => {
  await page.goto('/fleet');
  const { start, count, checkbox, checkboxes } = findCompare(page);
  await start.click();
  await checkbox(ORDERS).click();
  await leaveTab(page);
  const release = await delayAnswers(page, ANY_VIEW);
  const request = page.waitForRequest(ANY_VIEW);
  await returnToTab(page);
  await request;
  await expect(checkboxes).toHaveCount(12);
  await expect(checkbox(ORDERS)).toBeChecked();

  const response = page.waitForResponse(ANY_VIEW);
  release();
  await response;
  await expect(checkboxes).toHaveCount(12);
  await expect(checkbox(ORDERS)).toBeChecked();
  await expect(count).toHaveText('1 of 2 selected');
});

test('Reloading ends Compare mode', async ({ page }) => {
  await page.goto('/fleet');
  const { start, checkbox, checkboxes } = findCompare(page);
  await start.click();
  await checkbox(ORDERS).click();
  await page.reload();
  await expect(start).toBeEnabled();
  await expect(checkboxes).toHaveCount(0);
});

test('A crash ends Compare mode', async ({ page }) => {
  await page.goto('/fleet');
  const { start, checkbox, checkboxes } = findCompare(page);
  await start.click();
  await checkbox(ORDERS).click();
  await page.route(SUPPORTED, (route) => route.fulfill({ json: {} }));
  await chooseView(page, 'Supported');
  await expect(page.getByText('Something went wrong')).toBeVisible();
  await expect(findDropdown(page)).toHaveCount(0);

  await page.unroute(SUPPORTED);
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(findDropdown(page)).toHaveText('All Volumes (12)');
  await expect(page.locator('[data-volume-id]')).toHaveCount(12);
  await expect(checkboxes).toHaveCount(0);
});

test('The columns keep their proportions beside the checkboxes', async ({ page }) => {
  await page.goto('/fleet');
  await findCompare(page).start.click();
  await expect(findCompare(page).checkboxes).toHaveCount(12);
  const widths = await page
    .locator('th')
    .evaluateAll((cells) => cells.map((cell) => cell.getBoundingClientRect().width));
  const [checkboxWidth = 0, ...others] = widths;
  expect(Math.abs(checkboxWidth - 44)).toBeLessThan(2);
  const rest = others.reduce((sum, width) => sum + width, 0);
  expect(others.map((width) => Math.round((width / rest) * 100))).toEqual(SHARES);
});

test('The checkboxes stay in place beside the Volume column', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto('/fleet');
  const { start, cancel, submit, filters, section, checkbox } = findCompare(page);
  await start.click();
  const before = await getBox(checkbox(ORDERS));
  const linkBefore = await getBox(findLink(page, ORDERS));
  await page
    .locator('div:has(> table)')
    .evaluate((node) => node.scrollTo({ left: node.scrollWidth }));

  const scroller = await getBox(page.locator('div:has(> table)'));
  const last = await getBox(page.getByRole('columnheader', { name: 'Review status' }));
  expect(last.x + last.width).toBeLessThanOrEqual(scroller.x + scroller.width + 1);
  expect((await getBox(checkbox(ORDERS))).x).toBeCloseTo(before.x, 0);
  expect((await getBox(findLink(page, ORDERS))).x).toBeCloseTo(linkBefore.x, 0);
  expect(before.x + before.width).toBeLessThanOrEqual(linkBefore.x);
  // A gap between the two pinned columns would show the columns that scroll behind them.
  const [checkboxCell, volumeCell] = await page
    .locator('tbody tr')
    .first()
    .locator('td')
    .evaluateAll((cells) => cells.map((cell) => cell.getBoundingClientRect()).slice(0, 2));
  expect(checkboxCell?.right).toBeCloseTo(volumeCell?.left ?? 0, 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(800);

  const area = await getBox(section);
  for (const control of [findDropdown(page), cancel, submit, filters]) {
    const box = await getBox(control);
    expect(box.x).toBeGreaterThanOrEqual(area.x);
    expect(box.x + box.width).toBeLessThanOrEqual(area.x + area.width + 1);
    expect(await control.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
  }
});
