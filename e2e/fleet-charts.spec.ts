import type { Locator, Page } from '@playwright/test';
import { testVolumes } from '../src/server/tests/testVolumes.ts';
import { expect, test } from './fixtures.ts';
import {
  delayAnswers,
  failAnswers,
  leaveTab,
  returnToTab,
  skipRetriesUntilVisible,
} from './helpers.ts';

const HOUR_MS = 60 * 60 * 1000;

const LAST_3_HOURS = /\/api\/fleet\/utilization\?range=3h$/;
const LAST_24_HOURS = /\/api\/fleet\/utilization\?range=24h$/;
const ANY_RANGE = /\/api\/fleet\/utilization/;

const NOTE = '9 of 12 volumes with utilization data';
const SUMMARIES_3H = [
  'Utilization, last 3 hours: latest 36.1%, lowest 36.1%, highest 36.6%.',
  'Usage, last 3 hours: latest 2,510.8 GiB, lowest 2,510.8 GiB, highest 2,603 GiB.',
];
const SUMMARIES_24H = [
  'Utilization, last 24 hours: latest 36.1%, lowest 34.3%, highest 36.6%.',
  'Usage, last 24 hours: latest 2,510.8 GiB, lowest 2,288.9 GiB, highest 2,603 GiB.',
];

function findSection(page: Page) {
  const title = page.getByRole('heading', { name: 'Utilization over time' });
  const root = page.locator('section', { has: title });
  const findCard = (name: string) =>
    root.getByRole('heading', { name, exact: true }).locator('../..');
  return {
    root,
    title,
    dropdown: root.getByRole('combobox', { name: 'Time range' }),
    note: root.getByText(/with utilization data$/),
    utilization: findCard('Utilization (%)'),
    usage: findCard('Usage (GiB)'),
    /** Every drawn chart, named by its summary. */
    charts: root.getByLabel(/^(Utilization|Usage), last/),
    // Invisible panels hold the space behind the error, and do not count.
    skeletons: root.locator('.animate-skeleton').filter({ visible: true }),
    noResults: root.getByText('No Results'),
    error: root.getByRole('alert').filter({ hasText: "Couldn't load utilization" }),
    retry: root.getByRole('button', { name: 'Retry' }),
    /** The first thing below the section. */
    below: page.getByRole('button', { name: 'Volume Review' }),
  };
}

async function expectSummaries(page: Page, summaries: string[]) {
  const { charts } = findSection(page);
  await expect(charts).toHaveCount(summaries.length);
  for (const [index, summary] of summaries.entries()) {
    await expect(charts.nth(index)).toHaveAccessibleName(summary);
    await expect(charts.nth(index)).toBeVisible();
  }
}

async function expectStatCards(page: Page) {
  for (const [title, count] of [
    ['Total volumes', '12'],
    ['Needs review', '10'],
  ] as const) {
    const card = page.getByRole('heading', { name: title, exact: true }).locator('..');
    await expect(card.getByText(count, { exact: true })).toBeVisible();
  }
}

async function chooseRange(page: Page, name: string) {
  await findSection(page).dropdown.click();
  await page.getByRole('option', { name }).click();
}

async function getBox(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error('The element is not on screen');
  return box;
}

test("The charts summarise the fleet's last 3 hours", async ({ page }) => {
  await page.goto('/fleet');

  const { title, note, dropdown, utilization, usage } = findSection(page);
  await expect(title).toBeVisible();
  await expect(note).toHaveText(NOTE);
  await expect(dropdown).toHaveText('Last 3 hours');
  await expect(utilization).toBeVisible();
  await expect(usage).toBeVisible();
  await expectSummaries(page, SUMMARIES_3H);
});

test('Changing the range reloads only the charts', async ({ page }) => {
  await page.goto('/fleet');
  const { note, dropdown, charts, skeletons, below } = findSection(page);
  await expectSummaries(page, SUMMARIES_3H);
  await expectStatCards(page);
  await expect(page.getByRole('table').getByRole('button', { name: /^vol-/ })).toHaveCount(12);
  const belowBefore = await getBox(below);
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));

  const release = await delayAnswers(page, LAST_24_HOURS);
  await chooseRange(page, 'Last 24 hours');
  await expect(skeletons).toHaveCount(2);
  await expect(charts).toHaveCount(0);
  await expect(note).toHaveCount(0);
  await expect(dropdown).toHaveText('Last 24 hours');
  expect(await getBox(below)).toEqual(belowBefore);
  await expectStatCards(page);

  release();
  await expectSummaries(page, SUMMARIES_24H);
  await expect(note).toHaveText(NOTE);
  expect(await getBox(below)).toEqual(belowBefore);

  await chooseRange(page, 'Last 3 hours');
  await expectSummaries(page, SUMMARIES_3H);
  await expect(skeletons).toHaveCount(0);
  // The 3-hour charts came from the cache, and nothing else on the page loaded again.
  expect(requests).toEqual([expect.stringMatching(LAST_24_HOURS)]);
});

test('A slow answer never appears under another range', async ({ page }) => {
  await page.goto('/fleet');
  const { dropdown, skeletons } = findSection(page);
  await expectSummaries(page, SUMMARIES_3H);
  const release = await delayAnswers(page, LAST_24_HOURS);
  const isSlowRequest = { predicate: (request: { url(): string }) => LAST_24_HOURS.test(request.url()) };
  const settled = Promise.race([
    page.waitForEvent('requestfinished', isSlowRequest),
    page.waitForEvent('requestfailed', isSlowRequest),
  ]);
  await chooseRange(page, 'Last 24 hours');
  await expect(skeletons).toHaveCount(2);

  await chooseRange(page, 'Last 3 hours');
  release();
  await settled;

  await expect(dropdown).toHaveText('Last 3 hours');
  await expectSummaries(page, SUMMARIES_3H);
});

test('The filter does not change the charts', async ({ page }) => {
  await page.goto('/fleet');
  await expectSummaries(page, SUMMARIES_3H);

  await page.getByRole('combobox', { name: 'Volume view' }).click();
  await page.getByRole('option', { name: /^Supported/ }).click();
  await expect(page.getByRole('table').getByRole('button', { name: /^vol-/ })).toHaveCount(4);

  await expect(findSection(page).note).toHaveText(NOTE);
  await expectSummaries(page, SUMMARIES_3H);
});

test.describe('in another time zone', () => {
  // Half an hour off, so a local whole hour is never a UTC one.
  test.use({ timezoneId: 'Asia/Kolkata' });

  test('Times are shown in UTC', async ({ page, volumes }) => {
    await page.goto('/fleet');
    const { utilization, usage, charts } = findSection(page);
    await expectSummaries(page, SUMMARIES_3H);
    const newest = Math.max(
      ...volumes.flatMap(({ utilizationHistory }) => utilizationHistory.map(({ at }) => Date.parse(at))),
    );
    // The sample exactly 3 hours old has left the range by the time the page asks.
    const wholeHours = [2, 1, 0]
      .map((hours) => Math.floor(newest / HOUR_MS - hours) * HOUR_MS)
      .filter((time) => time >= newest - 2.5 * HOUR_MS)
      .map((time) => new Date(time).toISOString().slice(11, 16));

    for (const card of [utilization, usage]) {
      await expect(card.getByText('UTC', { exact: true })).toHaveCount(1);
      await expect(card.getByText(/^\d\d:\d\d$/)).toHaveText(wholeHours);
    }

    const box = await getBox(charts.first());
    await charts.first().hover({ position: { x: box.width - 14, y: box.height / 2 } });
    const date = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' })
      .formatToParts(newest)
      .reduce<Record<string, string>>((parts, { type, value }) => ({ ...parts, [type]: value }), {});
    const time = new Date(newest).toISOString().slice(11, 16);
    const pointTime = utilization.getByText(`${date.day} ${date.month}, ${time} UTC`, { exact: true });
    await expect(pointTime).toBeVisible();
    await expect(pointTime.locator('..')).toContainText('36.1%');
  });
});

test('The charts stay side by side in a narrow window', async ({ page }) => {
  await page.goto('/fleet');
  const { utilization, usage, charts } = findSection(page);
  await expectSummaries(page, SUMMARIES_3H);

  for (const width of [1440, 800]) {
    await page.setViewportSize({ width, height: 900 });
    // The chart follows its card a moment after the window changes.
    await expect(async () => {
      const [left, right, chart] = await Promise.all([
        getBox(utilization),
        getBox(usage),
        getBox(charts.first()),
      ]);
      expect(right.y).toBe(left.y);
      expect(right.x).toBeGreaterThan(left.x + left.width);
      expect(right.width).toBeCloseTo(left.width);
      expect([left.height, right.height]).toEqual([180, 180]);
      expect(chart.x + chart.width).toBeLessThanOrEqual(left.x + left.width);
    }).toPass({ timeout: 5000 });
    for (const area of [page.getByRole('main'), page.locator('html')]) {
      expect(await area.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
    }
  }
});

test.describe('with samples 4 hours old', () => {
  test.use({
    // eslint-disable-next-line no-empty-pattern -- Playwright requires a destructured argument
    volumes: async ({}, use) => use(testVolumes(new Date(Date.now() - 4 * HOUR_MS))),
  });

  test('Samples older than the range leave the charts empty', async ({ page }) => {
    await page.goto('/fleet');
    const { note, noResults, charts } = findSection(page);
    await expect(noResults).toHaveCount(2);
    await expect(note).toHaveText('0 of 12 volumes with utilization data');

    await chooseRange(page, 'Last 24 hours');
    await expect(charts).toHaveCount(2);
    for (const chart of await charts.all()) {
      await expect(chart.locator('.recharts-line-curve')).toBeVisible();
    }
    await expect(noResults).toHaveCount(0);
    await expect(note).toHaveText(NOTE);
  });
});

test.describe('with no volumes', () => {
  test.use({ volumes: [] });

  test('An empty account has empty charts', async ({ page }) => {
    await page.goto('/fleet');

    const { note, noResults } = findSection(page);
    await expect(noResults).toHaveCount(2);
    await expect(note).toHaveText('0 of 0 volumes with utilization data');
  });
});

test.describe('with one volume', () => {
  test.use({
    // eslint-disable-next-line no-empty-pattern -- Playwright requires a destructured argument
    volumes: async ({}, use) => use(testVolumes(new Date()).slice(0, 1)),
  });

  test('the note uses the singular', async ({ page }) => {
    await page.goto('/fleet');

    await expect(findSection(page).note).toHaveText('1 of 1 volume with utilization data');
  });
});

test('The charts fail and recover', async ({ page }) => {
  await page.clock.install();
  const attempts = await failAnswers(page, ANY_RANGE);
  await page.goto('/fleet');
  const section = findSection(page);
  const { title, note, dropdown, utilization, usage, skeletons, error, retry, below } = section;
  await expect.poll(() => attempts.count).toBe(2);
  await expect(skeletons).toHaveCount(2);
  await expect(note).toHaveCount(0);
  await expect(error).toHaveCount(0);
  const [belowBefore, left, right] = [await getBox(below), await getBox(utilization), await getBox(usage)];

  await skipRetriesUntilVisible(page, error);
  expect(attempts.count).toBe(4);
  await expect(error).toHaveCount(1);
  await expect(retry).toHaveCount(1);
  await expect(utilization).toBeHidden();
  await expect(usage).toBeHidden();
  await expect(skeletons).toHaveCount(0);
  await expect(note).toHaveCount(0);
  await expect(title).toBeVisible();
  await expect(dropdown).toBeEnabled();
  const errorBox = await getBox(error);
  expect(errorBox).toMatchObject({ x: left.x, y: left.y, height: left.height });
  expect(errorBox.x + errorBox.width).toBeCloseTo(right.x + right.width);
  expect(await getBox(below)).toEqual(belowBefore);
  await expectStatCards(page);

  await page.unroute(ANY_RANGE);
  const release = await delayAnswers(page, ANY_RANGE);
  await retry.click();
  await expect(skeletons).toHaveCount(2);
  await expect(error).toHaveCount(0);

  release();
  await expectSummaries(page, SUMMARIES_3H);
  await expect(note).toHaveText(NOTE);
  expect(await getBox(below)).toEqual(belowBefore);
});

test('Another range can be chosen after a failure', async ({ page }) => {
  await page.clock.install();
  await failAnswers(page, LAST_3_HOURS);
  await page.goto('/fleet');
  const { note, error } = findSection(page);
  await skipRetriesUntilVisible(page, error);

  await chooseRange(page, 'Last 24 hours');

  await expectSummaries(page, SUMMARIES_24H);
  await expect(error).toHaveCount(0);
  await expect(note).toHaveText(NOTE);
});

test('Returning to the tab refreshes the charts silently', async ({ page }) => {
  await page.goto('/fleet');
  const { note, skeletons } = findSection(page);
  await expectSummaries(page, SUMMARIES_3H);

  await leaveTab(page);
  const answer = await (await page.request.get('/api/fleet/utilization?range=3h')).json();
  const release = await delayAnswers(page, LAST_3_HOURS, { ...answer, coveredVolumes: 8 });
  const refresh = page.waitForRequest(LAST_3_HOURS);
  await returnToTab(page);
  await refresh;
  await expectSummaries(page, SUMMARIES_3H);
  await expect(note).toHaveText(NOTE);
  await expect(skeletons).toHaveCount(0);

  release();
  await expect(note).toHaveText('8 of 12 volumes with utilization data');
  await expectSummaries(page, SUMMARIES_3H);
});

test('A failed refresh replaces the charts with the error', async ({ page }) => {
  await page.clock.install();
  await page.goto('/fleet');
  const { note, charts, skeletons, error, retry } = findSection(page);
  await expectSummaries(page, SUMMARIES_3H);

  await leaveTab(page);
  const attempts = await failAnswers(page, ANY_RANGE);
  await returnToTab(page);
  await expect.poll(() => attempts.count).toBe(2);
  await expectSummaries(page, SUMMARIES_3H);
  await expect(note).toHaveText(NOTE);
  await expect(skeletons).toHaveCount(0);

  await skipRetriesUntilVisible(page, error);
  expect(attempts.count).toBe(4);
  await expect(retry).toBeVisible();
  await expect(charts).toHaveCount(0);
  await expect(note).toHaveCount(0);
});

test('Reloading the page resets the range', async ({ page }) => {
  await page.goto('/fleet');
  await chooseRange(page, 'Last 24 hours');
  await expectSummaries(page, SUMMARIES_24H);

  await page.reload();

  await expect(findSection(page).dropdown).toHaveText('Last 3 hours');
  await expectSummaries(page, SUMMARIES_3H);
});

test('A crash stays inside the section', async ({ page }) => {
  await page.goto('/fleet');
  const { title, dropdown, skeletons } = findSection(page);
  await expectSummaries(page, SUMMARIES_3H);
  await page.route(LAST_24_HOURS, (route) => route.fulfill({ json: null }));
  await chooseRange(page, 'Last 24 hours');

  const crash = page.getByRole('alert');
  await expect(crash).toHaveText('Something went wrongRetry');
  await expect(title).toHaveCount(0);
  await expect(dropdown).toHaveCount(0);
  await expectStatCards(page);

  await page.unroute(LAST_24_HOURS);
  const release = await delayAnswers(page, ANY_RANGE);
  await crash.getByRole('button', { name: 'Retry' }).click();
  await expect(skeletons).toHaveCount(2);
  await expect(dropdown).toHaveText('Last 3 hours');
  await expect(crash).toHaveCount(0);

  release();
  await expectSummaries(page, SUMMARIES_3H);
});
