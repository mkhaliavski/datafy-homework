import type { Page } from '@playwright/test';
import { TEST_NOW, testVolumes } from '../src/server/tests/testVolumes.ts';
import {
  closeComparison,
  comparePair,
  DIFFERENCE_COLOR,
  findCompare,
  findComparison,
  TRAINING,
  UNNAMED,
} from './comparison.ts';
import {
  answerNotFound,
  closeDrawer,
  detailsOf,
  findDrawer,
  findLink,
  formatUtcDate,
  LEGACY,
  LONG_NAME,
  openVolume,
  ORDERS,
  recordRequests,
  REVIEWED,
} from './drawer.ts';
import { expect, test } from './fixtures.ts';
import {
  delayAnswers,
  failAnswers,
  getBox,
  leaveTab,
  returnToTab,
  skipRetriesUntilVisible,
} from './helpers.ts';

const DIFFERING = ['Current Size', 'Used', 'Utilization', 'IOPS', 'Throughput', 'Region'];
const LOAD_ERROR = "Couldn't load volume details";
const [sample] = testVolumes(TEST_NOW);
if (!sample) throw new Error('The sample data is empty');

const compareOrders = (page: Page) => comparePair(page, ORDERS, TRAINING);

async function expectNoOverflow(page: Page) {
  const { root, scroller } = findComparison(page);
  for (const area of [root, scroller]) {
    expect(await area.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  }
}

test('Two volumes stand side by side', async ({ page, volumes }) => {
  await page.goto('/fleet');
  await compareOrders(page);
  const { left, right, rows, values } = findComparison(page);
  await expect(left).toHaveText(`${ORDERS}orders-db-data`);
  await expect(right).toHaveText(`${TRAINING}ml-training-cache`);
  const dates = [ORDERS, TRAINING].map((id) =>
    formatUtcDate(volumes.find((volume) => volume.id === id)?.lastAttached ?? ''),
  );
  const expected: [string, string, string][] = [
    ['Eligibility', 'Supported', 'Supported'],
    ['AutoScale status', 'No AutoScaler', 'No AutoScaler'],
    ['Current Size', '1,000 GiB', '4,096 GiB'],
    ['Used', '120 GiB', '737 GiB'],
    ['Utilization', '12%', '18%'],
    ['Volume Type', 'gp3', 'gp3'],
    ['IOPS', '3,000', '16,000'],
    ['Throughput', '125', '1,000'],
    ['State', 'in-use', 'in-use'],
    ['Last attached (UTC)', dates[0] ?? '', dates[1] ?? ''],
    ['Region', 'us-east-1', 'us-west-2'],
    ['Review status', 'Needs review', 'Needs review'],
  ];
  await expect(rows).toHaveCount(expected.length);
  for (const [index, [label, first, second]] of expected.entries()) {
    await expect(rows.nth(index).getByRole('rowheader')).toContainText(label);
    await expect(values(label)).toHaveText([first, second]);
  }
});

test('Rows that differ are highlighted', async ({ page }) => {
  await page.goto('/fleet');
  await compareOrders(page);
  const { row, note } = findComparison(page);
  await expect(note).toBeVisible();
  for (const label of DIFFERING) {
    await expect(row(label)).toHaveCSS('background-color', DIFFERENCE_COLOR);
    await expect(row(label).getByRole('rowheader')).toHaveAccessibleName(`${label} Different`);
  }
  for (const label of ['Eligibility', 'AutoScale status', 'Volume Type', 'State', 'Review status']) {
    await expect(row(label)).not.toHaveCSS('background-color', DIFFERENCE_COLOR);
    await expect(row(label).getByRole('rowheader')).toHaveAccessibleName(label);
  }
});

test.describe('Dates are compared as they are shown', () => {
  const cases = [
    { times: ['2026-02-11T07:30:00Z', '2026-02-11T10:05:00Z'], dates: ['11 Feb 2026', '11 Feb 2026'] },
    { times: ['2026-02-10T23:59:00Z', '2026-02-11T00:01:00Z'], dates: ['10 Feb 2026', '11 Feb 2026'] },
  ];
  for (const { times, dates } of cases) {
    test.describe(dates.join(' and '), () => {
      const pair = [ORDERS, TRAINING].map((id, index) => ({
        ...sample,
        id,
        lastAttached: times[index] ?? null,
      }));
      test.use({ volumes: [pair, { scope: 'test' }] });
      test('the row follows the dates', async ({ page }) => {
        await page.goto('/fleet');
        await compareOrders(page);
        const { values, different } = findComparison(page);
        await expect(values('Last attached')).toHaveText(dates);
        await expect(different).toHaveCount(dates[0] === dates[1] ? 0 : 1);
      });
    });
  }
});

test.describe('with two equal volumes', () => {
  const pair = [sample, { ...sample, id: TRAINING, name: 'copy' }];
  test.use({ volumes: [pair, { scope: 'test' }] });
  test('Equal volumes have no highlighted row', async ({ page }) => {
    await page.goto('/fleet');
    await compareOrders(page);
    const { right, values, different, note } = findComparison(page);
    await expect(right).toContainText('copy');
    await expect(values('Utilization')).toHaveText(['12%', '12%']);
    await expect(different).toHaveCount(0);
    await expect(note).toHaveCount(0);
  });
});

test('A missing value is not a difference', async ({ page }) => {
  await page.goto('/fleet');
  await comparePair(page, ORDERS, UNNAMED);
  const { right, values, different } = findComparison(page);
  await expect(right.getByText('No Name tag')).toHaveCSS('color', 'rgb(92, 99, 128)');
  for (const label of ['Used', 'Utilization', 'Last attached']) {
    await expect(values(label).nth(1)).toHaveText('N/A');
  }
  await expect(different).toHaveText([/^Current Size/, /^Region/]);
});

test('The Comparison only shows values', async ({ page }) => {
  await page.goto('/fleet');
  await compareOrders(page);
  const { root, values } = findComparison(page);
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
  await expect(root.getByRole('button')).toHaveCount(3);
  await expect(root.getByRole('button', { name: 'About No AutoScaler' })).toHaveCount(2);
  await expect(root.locator('a, input, .recharts-wrapper')).toHaveCount(0);
});

test('X, Escape and a click outside close it', async ({ page }) => {
  await page.goto('/fleet');
  const { root, close } = findComparison(page);
  await compareOrders(page);
  await close.click();
  await expect(root).toHaveCount(0);

  await compareOrders(page);
  await closeComparison(page);

  await compareOrders(page);
  const link = await getBox(findLink(page, ORDERS));
  await page.mouse.click(link.x + 5, link.y + link.height / 2);
  await expect(root).toHaveCount(0);
  await expect(findDrawer(page).root).toHaveCount(0);
  await expect(findCompare(page).start).toBeFocused();
});

test('The keyboard stays in the Comparison', async ({ page }) => {
  await page.goto('/fleet');
  await compareOrders(page);
  const { root, close, values } = findComparison(page);
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
  await expect(root).toBeFocused();
  let closeVisits = 0;
  for (let press = 0; press < 8; press += 1) {
    await page.keyboard.press('Tab');
    // The browser's own guards beside the window pass the focus on.
    await expect(root.locator(':focus')).toHaveCount(1);
    if (await close.evaluate((node) => node === document.activeElement)) closeVisits += 1;
  }
  expect(closeVisits).toBeGreaterThan(1);
});

test('The window has its size and keeps its top in place', async ({ page }) => {
  await page.goto('/fleet');
  await compareOrders(page);
  const { root, title, close, left, right, row, values, scroller } = findComparison(page);
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
  const box = await getBox(root);
  expect(box.width).toBe(720);
  expect(box.x).toBeCloseTo(360, 0);
  expect(box.y).toBeCloseTo(900 - box.y - box.height, 0);
  const label = await getBox(row('IOPS').getByRole('rowheader'));
  const first = await getBox(values('IOPS').nth(0));
  const second = await getBox(values('IOPS').nth(1));
  expect(label.x + label.width).toBeLessThanOrEqual(first.x);
  expect(first.width).toBeCloseTo(second.width, 0);
  expect((await getBox(left)).x).toBeCloseTo(first.x, 0);

  await page.setViewportSize({ width: 1440, height: 400 });
  await scroller.evaluate((node) => node.scrollTo({ top: node.scrollHeight }));
  expect((await getBox(root)).height).toBeLessThanOrEqual(400);
  for (const part of [title, close, left, right, row('Review status')]) {
    await expect(part).toBeInViewport({ ratio: 1 });
  }
  const header = await getBox(right);
  expect((await getBox(row('Review status'))).y).toBeGreaterThanOrEqual(header.y + header.height);
});

test('A shadow shows that more rows are below', async ({ page }) => {
  await page.goto('/fleet');
  await compareOrders(page);
  const { root, values, row, scroller, scrollShadow } = findComparison(page);
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
  await expect(scrollShadow).toHaveCount(0);

  await page.setViewportSize({ width: 800, height: 600 });
  await expect(scrollShadow).toBeVisible();
  const window = await getBox(root);
  const shadow = await getBox(scrollShadow);
  expect(shadow.width).toBe(window.width);
  expect(shadow.y + shadow.height).toBeCloseTo(window.y + window.height, 0);

  await scroller.evaluate((node) => node.scrollTo({ top: node.scrollHeight }));
  await expect(row('Review status')).toBeInViewport({ ratio: 1 });
  await expect(scrollShadow).toHaveCount(0);

  await scroller.evaluate((node) => node.scrollTo({ top: 0 }));
  await expect(scrollShadow).toBeVisible();
});

test('A narrow window keeps the values side by side', async ({ page }) => {
  await page.goto('/fleet');
  await comparePair(page, ORDERS, REVIEWED);
  await page.setViewportSize({ width: 375, height: 812 });
  const { root, right, rows, row, values, scroller } = findComparison(page);
  await expect(right).toContainText(LONG_NAME);
  expect(await getBox(root)).toEqual({ x: 0, y: 0, width: 375, height: 812 });
  await expectNoOverflow(page);
  for (const item of await rows.all()) {
    const label = await getBox(item.getByRole('rowheader'));
    const first = await getBox(item.getByRole('cell').nth(0));
    const second = await getBox(item.getByRole('cell').nth(1));
    expect(label.y + label.height).toBeLessThanOrEqual(first.y);
    expect(first.y).toBeCloseTo(second.y, 0);
    expect(first.x + first.width).toBeLessThanOrEqual(second.x);
  }
  await scroller.evaluate((node) => node.scrollTo({ top: node.scrollHeight }));
  await expect(row('Review status')).toBeInViewport({ ratio: 1 });
  await expect(values('Review status')).toHaveText(['Needs review', 'Reviewed']);
});

test('Values are skeletons until they arrive', async ({ page }) => {
  await page.goto('/fleet');
  const release = await delayAnswers(page, detailsOf(TRAINING));
  await compareOrders(page);
  const { left, right, rows, values, skeletons, different, note } = findComparison(page);
  await expect(left).toContainText('orders-db-data');
  await expect(right).toHaveText(TRAINING);
  await expect(rows).toHaveCount(12);
  await expect(values('Utilization')).toHaveText(['12%', '']);
  await expect(skeletons).toHaveCount(13);
  await expect(different).toHaveCount(0);

  release();
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
  await expect(skeletons).toHaveCount(0);
  await expect(note).toBeVisible();
});

test('Another pair never shows the previous values', async ({ page }) => {
  await page.goto('/fleet');
  const { root, right, values, skeletons } = findComparison(page);
  await compareOrders(page);
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
  await closeComparison(page);

  await delayAnswers(page, detailsOf(LEGACY));
  await comparePair(page, ORDERS, LEGACY);
  await expect(values('Utilization')).toHaveText(['12%', '']);
  await expect(right).toHaveText(LEGACY);
  await expect(skeletons).toHaveCount(13);
  await expect(root).not.toContainText('ml-training-cache');
});

test('Volumes seen before appear at once', async ({ page }) => {
  await page.clock.install();
  await page.goto('/fleet');
  const { values, skeletons } = findComparison(page);
  await compareOrders(page);
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
  await closeComparison(page);

  const requests = recordRequests(page);
  const countDetails = () => requests.filter((url) => /\/volumes\/vol-\w+$/.test(url)).length;
  await compareOrders(page);
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
  expect(countDetails()).toBe(0);
  await closeComparison(page);

  await page.clock.runFor(61_000);
  await delayAnswers(page, /\/api\/volumes\/vol-\w+$/);
  await compareOrders(page);
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
  await expect(skeletons).toHaveCount(0);
  await expect.poll(countDetails).toBe(2);
});

test('One volume fails and recovers', async ({ page }) => {
  await page.clock.install();
  await page.goto('/fleet');
  const attempts = await failAnswers(page, detailsOf(TRAINING));
  await compareOrders(page);
  const { right, values, skeletons, different, note } = findComparison(page);
  await expect(skeletons).toHaveCount(13);
  await skipRetriesUntilVisible(page, right.getByText(LOAD_ERROR));
  expect(attempts.count).toBe(4);
  await expect(right).toContainText(TRAINING);
  await expect(values('Utilization')).toHaveText(['12%', '']);
  await expect(skeletons).toHaveCount(0);
  await expect(different).toHaveCount(0);

  await page.unroute(detailsOf(TRAINING));
  const release = await delayAnswers(page, detailsOf(TRAINING));
  await right.getByRole('button', { name: 'Retry' }).click();
  await expect(skeletons).toHaveCount(13);
  release();
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
  await expect(note).toBeVisible();
});

test('Both volumes fail separately', async ({ page }) => {
  await page.clock.install();
  await page.goto('/fleet');
  await failAnswers(page, detailsOf(ORDERS));
  await failAnswers(page, detailsOf(TRAINING));
  await compareOrders(page);
  const { left, right, values } = findComparison(page);
  await skipRetriesUntilVisible(page, left.getByText(LOAD_ERROR));
  await skipRetriesUntilVisible(page, right.getByText(LOAD_ERROR));

  await page.unroute(detailsOf(ORDERS));
  await left.getByRole('button', { name: 'Retry' }).click();
  await expect(values('Utilization')).toHaveText(['12%', '']);
  await expect(right.getByText(LOAD_ERROR)).toBeVisible();
});

test('A volume that does not exist', async ({ page }) => {
  await page.goto('/fleet');
  await answerNotFound(page, detailsOf(TRAINING));
  await compareOrders(page);
  const { root, right, values, different } = findComparison(page);
  await expect(right).toHaveText(`${TRAINING}Volume not found`);
  await expect(root.getByRole('button', { name: 'Retry' })).toHaveCount(0);
  await expect(values('Utilization')).toHaveText(['12%', '']);
  await expect(different).toHaveCount(0);
});

test('Returning to the tab refreshes both volumes silently', async ({ page, volumes }) => {
  await page.setViewportSize({ width: 1440, height: 400 });
  await page.goto('/fleet');
  await compareOrders(page);
  const { values, skeletons, different, row, scroller } = findComparison(page);
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
  await scroller.evaluate((node) => node.scrollTo({ top: 60 }));

  await leaveTab(page);
  const orders = volumes.find((volume) => volume.id === ORDERS);
  if (!orders) throw new Error('orders-db-data is missing');
  const release = await delayAnswers(page, detailsOf(ORDERS), { ...orders, utilizationPct: 18 });
  const requests = Promise.all([
    page.waitForRequest(detailsOf(ORDERS)),
    page.waitForRequest(detailsOf(TRAINING)),
  ]);
  await returnToTab(page);
  await requests;
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
  await expect(skeletons).toHaveCount(0);

  release();
  await expect(values('Utilization')).toHaveText(['18%', '18%']);
  await expect(row('Utilization')).not.toHaveCSS('background-color', DIFFERENCE_COLOR);
  await expect(different.first()).toBeAttached();
  expect(await scroller.evaluate((node) => node.scrollTop)).toBe(60);
});

test('A failed refresh replaces the values with the error', async ({ page }) => {
  await page.clock.install();
  await page.goto('/fleet');
  await compareOrders(page);
  const { right, values, skeletons, different } = findComparison(page);
  await expect(values('Utilization')).toHaveText(['12%', '18%']);

  await leaveTab(page);
  const attempts = await failAnswers(page, detailsOf(TRAINING));
  await returnToTab(page);
  await expect.poll(() => attempts.count).toBe(1);
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
  await skipRetriesUntilVisible(page, right.getByText(LOAD_ERROR));
  await expect(values('Utilization')).toHaveText(['12%', '']);
  await expect(different).toHaveCount(0);

  await page.unroute(detailsOf(TRAINING));
  await delayAnswers(page, detailsOf(TRAINING));
  await right.getByRole('button', { name: 'Retry' }).click();
  await expect(skeletons).toHaveCount(13);
  await expect(values('Utilization')).toHaveText(['12%', '']);
});

test('A Review saved in the drawer is in the Comparison', async ({ page }) => {
  await page.goto('/fleet');
  const { start, checkbox, submit } = findCompare(page);
  await start.click();
  await checkbox(ORDERS).click();
  await checkbox(REVIEWED).click();
  await openVolume(page, ORDERS);
  const { noteInput, saveButton, review } = findDrawer(page);
  await noteInput.fill('Looks fine');
  await saveButton.click();
  await expect(review).toBeVisible();
  await closeDrawer(page);

  await submit.click();
  const { values, row } = findComparison(page);
  await expect(values('Review status')).toHaveText(['Reviewed', 'Reviewed']);
  await expect(row('Review status')).not.toHaveCSS('background-color', DIFFERENCE_COLOR);
});

test('Reloading the page closes the Comparison', async ({ page }) => {
  await page.goto('/fleet');
  await compareOrders(page);
  await page.reload();
  await expect(findLink(page, ORDERS)).toBeVisible();
  await expect(findComparison(page).root).toHaveCount(0);
});

test('A crash stays inside the Comparison', async ({ page }) => {
  await page.goto('/fleet');
  await page.route(detailsOf(TRAINING), (route) => route.fulfill({ json: null }));
  await compareOrders(page);
  const { root, title, close, rows, values, skeletons, crash } = findComparison(page);
  await expect(crash).toBeVisible();
  await expect(title).toBeVisible();
  await expect(close).toBeVisible();
  await expect(rows).toHaveCount(0);
  await expect(findLink(page, ORDERS)).toBeVisible();

  await page.unroute(detailsOf(TRAINING));
  const release = await delayAnswers(page, /\/api\/volumes\/vol-\w+$/);
  await root.getByRole('button', { name: 'Retry' }).click();
  await expect(skeletons).toHaveCount(26);
  release();
  await expect(values('Utilization')).toHaveText(['12%', '18%']);
});
