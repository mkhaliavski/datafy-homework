import type { Page } from '@playwright/test';
import { TEST_NOW, testVolumes } from '../src/server/tests/testVolumes.ts';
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

const ORDERS = 'vol-0a1b2c3d4e5f60718';
const LEGACY = 'vol-0b6e4d1a7c9f32850';
const REVIEWED = 'vol-05a9c1d7e3b48f260';
const LONG_NAME =
  'Finance Reconciliation Batch Staging Volume with Extended Retention and Multi-Region Replication Window';

const detailsOf = (id: string) => new RegExp(`/api/volumes/${id}$`);
const samplesOf = (id: string, range = '') =>
  new RegExp(`/api/volumes/${id}/utilization\\?range=${range}`);
const allOf = (id: string) => new RegExp(`/api/volumes/${id}`);

const SUMMARIES_3H = [
  'Utilization, last 3 hours: latest 12%, lowest 12%, highest 14%.',
  'Usage, last 3 hours: latest 120 GiB, lowest 120 GiB, highest 140 GiB.',
];
const SUMMARIES_24H = [
  'Utilization, last 24 hours: latest 12%, lowest 8%, highest 14%.',
  'Usage, last 24 hours: latest 120 GiB, lowest 80 GiB, highest 140 GiB.',
];

const LABELS = [
  'Volume ID',
  'Instance ID',
  'Region',
  'Volume Type',
  'State',
  'Last attached (UTC)',
  'Utilization',
  'Used',
  'Current Size',
  'Original Size',
  'IOPS',
  'Throughput',
  'Cluster',
  'Node Group',
  'Eligibility',
  'AutoScale status',
  'Review status',
];

function findDrawer(page: Page) {
  const root = page.getByRole('dialog');
  const title = root.getByRole('heading', { level: 2 }).first();
  const findSection = (name: string) =>
    root.locator('section', { has: page.getByRole('heading', { name, exact: true }) });
  const charts = findSection('Utilization over time');
  const tags = findSection('Volume tags');
  return {
    root,
    title,
    /** The line under the title. */
    name: title.locator('+ *'),
    close: root.getByRole('button', { name: 'Close' }),
    /** The element that scrolls the content. */
    scroller: root.locator('.overflow-y-auto'),
    labels: root.locator('dl').first().locator('dt'),
    value: (label: string) =>
      root
        .locator('dl')
        .first()
        .locator('> div')
        .filter({ has: page.locator('dt').getByText(label, { exact: true }) })
        .locator('dd'),
    notes: findSection('Eligibility notes'),
    tags,
    chip: tags.locator('h2 + span'),
    /** The section with both charts. */
    charts,
    dropdown: root.getByRole('combobox', { name: 'Time range' }),
    /** Every drawn chart, named by its summary. */
    drawnCharts: charts.getByLabel(/^(Utilization|Usage), last/),
    findCard: (name: string) => charts.getByRole('heading', { name, exact: true }).locator('../..'),
    // Invisible panels hold the space behind the error, and do not count.
    skeletons: root.locator('.animate-skeleton').filter({ visible: true }),
    chartSkeletons: charts.locator('.animate-skeleton').filter({ visible: true }),
    alert: root.getByRole('alert'),
    retry: root.getByRole('button', { name: 'Retry' }),
    notFound: root.getByText('Volume not found'),
  };
}

/** Found by text, because the page behind an open drawer has no roles. */
const findLink = (page: Page, id: string) => page.locator('table').getByText(id, { exact: true });

async function openVolume(page: Page, id: string) {
  await findLink(page, id).click();
  await expect(findDrawer(page).title).toHaveText(id);
}

async function closeDrawer(page: Page) {
  await page.keyboard.press('Escape');
  await expect(findDrawer(page).root).toHaveCount(0);
}

async function chooseRange(page: Page, name: string) {
  await findDrawer(page).dropdown.click();
  await page.getByRole('option', { name }).click();
}

async function expectSummaries(page: Page, summaries: string[]) {
  const { drawnCharts } = findDrawer(page);
  await expect(drawnCharts).toHaveCount(summaries.length);
  for (const [index, summary] of summaries.entries()) {
    await expect(drawnCharts.nth(index)).toHaveAccessibleName(summary);
  }
}

/** Waits until everything about orders-db-data is on screen. */
async function expectOrdersLoaded(page: Page) {
  await expect(findDrawer(page).value('Utilization')).toHaveText('12%');
  await expectSummaries(page, SUMMARIES_3H);
}

async function answerNotFound(page: Page, url: RegExp) {
  await page.route(url, (route) =>
    route.fulfill({
      status: 404,
      json: { error: { code: 'volume_not_found', path: [], message: 'No such volume' } },
    }),
  );
}

function recordRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  return requests;
}

/** `10 Feb 2026` */
function formatUtcDate(date: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).formatToParts(new Date(date));
  const find = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${find('day')} ${find('month')} ${find('year')}`;
}

test('A Volume ID opens its details', async ({ page, volumes }) => {
  const lastAttached = volumes.find(({ id }) => id === ORDERS)?.lastAttached;
  if (!lastAttached) throw new Error('The sample volume has no attachment date');
  await page.goto('/fleet');
  const { root, title, name, labels, value } = findDrawer(page);
  await expect(findLink(page, ORDERS)).toBeVisible();
  await expect(root).toHaveCount(0);

  await findLink(page, ORDERS).click();

  await expect(title).toHaveText(ORDERS);
  await expect(root).toHaveAccessibleName(ORDERS);
  await expect(name).toHaveText('orders-db-data');
  await expect(labels).toHaveText(LABELS);
  const values = [
    ORDERS,
    'i-0b7e1c9a2d4f58601',
    'us-east-1',
    'gp3',
    'in-use',
    formatUtcDate(lastAttached),
    '12%',
    '120 GiB',
    '1,000 GiB',
    '1,000 GiB',
    '3,000',
    '125',
    'prod-eks',
    'prod-ng-general',
    'Supported',
    'No AutoScaler',
    'Needs review',
  ];
  for (const [index, label] of LABELS.entries()) {
    await expect(value(label)).toHaveText(values[index] ?? '');
  }
});

test('Notes and tags are listed in full', async ({ page }) => {
  await page.goto('/fleet');
  await openVolume(page, ORDERS);

  const { notes, tags, chip } = findDrawer(page);
  await expect(notes.getByRole('listitem').locator('p')).toHaveText([
    'Low utilization',
    '12% of 1,000 GiB is used',
    'No AutoScale rule',
    'No rule matches this volume yet',
  ]);
  await expect(chip).toHaveText('3');
  await expect(tags.locator('dt, dd')).toHaveText([
    'Name',
    'orders-db-data',
    'CSIVolumeName',
    'pvc-305e5d66-3e2d-4ff7-9ddb-18e32a1ac2ad',
    'Team',
    'payments',
  ]);
});

test('A reviewed volume says so', async ({ page }) => {
  await page.goto('/fleet');
  await openVolume(page, REVIEWED);

  await expect(findDrawer(page).value('Review status')).toHaveText('Reviewed');
});

test('Missing values read "N/A"', async ({ page }) => {
  await page.goto('/fleet');
  const { name, value, charts } = findDrawer(page);
  await openVolume(page, 'vol-0c47e8b15a2d9f630');

  await expect(name).toHaveText('No Name tag');
  await expect(name.getByText('No Name tag')).toHaveCSS('color', 'rgb(92, 99, 128)');
  for (const label of ['Last attached (UTC)', 'Utilization', 'Used']) {
    await expect(value(label)).toHaveText('N/A');
  }
  await expect(charts.getByText('No Results')).toHaveCount(2);

  await closeDrawer(page);
  await openVolume(page, 'vol-0f1c7a9e5d3b28640');
  for (const label of ['Instance ID', 'Cluster', 'Node Group']) {
    await expect(value(label)).toHaveText('N/A');
  }
});

test.describe('with a bare volume', () => {
  const [volume] = testVolumes(TEST_NOW);
  if (!volume) throw new Error('The sample data is empty');
  test.use({ volumes: [{ ...volume, eligibilityNotes: [], tags: [] }] });

  test('A volume without notes and tags', async ({ page }) => {
    await page.goto('/fleet');
    await openVolume(page, ORDERS);

    const { notes, tags, chip } = findDrawer(page);
    await expect(notes).toHaveText('Eligibility notesN/A');
    await expect(chip).toHaveText('0');
    await expect(tags).toHaveText('Volume tags0N/A');
  });
});

test("The charts show the volume's last 3 hours", async ({ page }) => {
  await page.goto('/fleet');
  await openVolume(page, ORDERS);

  const { root, dropdown, findCard } = findDrawer(page);
  await expect(dropdown).toHaveText('Last 3 hours');
  await expectSummaries(page, SUMMARIES_3H);
  // Measured only after the drawer has stopped moving.
  await expect.poll(async () => (await getBox(root)).x).toBe(1012);
  const upper = await getBox(findCard('Utilization (%)'));
  const lower = await getBox(findCard('Usage (GiB)'));
  expect(lower.x).toBe(upper.x);
  expect(lower.y).toBeGreaterThan(upper.y);
});

test("Changing the range reloads only the drawer's charts", async ({ page }) => {
  await page.goto('/fleet');
  const fleetCharts = page.locator('main').getByLabel(/^(Utilization|Usage), last 3 hours/);
  await expect(fleetCharts).toHaveCount(2);
  await openVolume(page, ORDERS);
  const { value, skeletons, chartSkeletons } = findDrawer(page);
  await expectOrdersLoaded(page);

  const requests = recordRequests(page);
  const release = await delayAnswers(page, samplesOf(ORDERS, '24h'));
  await chooseRange(page, 'Last 24 hours');
  await expect(chartSkeletons).toHaveCount(2);
  await expect(skeletons).toHaveCount(2);
  await expect(value('Utilization')).toHaveText('12%');

  release();
  await expectSummaries(page, SUMMARIES_24H);

  await chooseRange(page, 'Last 3 hours');
  await expectSummaries(page, SUMMARIES_3H);
  await expect(skeletons).toHaveCount(0);
  await expect(fleetCharts).toHaveCount(2);
  expect(requests).toEqual([expect.stringMatching(samplesOf(ORDERS, '24h'))]);
});

test('A slow answer never appears under another range', async ({ page }) => {
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  await expectOrdersLoaded(page);
  const { dropdown, chartSkeletons } = findDrawer(page);
  const release = await delayAnswers(page, samplesOf(ORDERS, '24h'));
  const isSlowRequest = {
    predicate: (request: { url(): string }) => samplesOf(ORDERS, '24h').test(request.url()),
  };
  const settled = Promise.race([
    page.waitForEvent('requestfinished', isSlowRequest),
    page.waitForEvent('requestfailed', isSlowRequest),
  ]);
  await chooseRange(page, 'Last 24 hours');
  await expect(chartSkeletons).toHaveCount(2);

  await chooseRange(page, 'Last 3 hours');
  release();
  await settled;

  await expect(dropdown).toHaveText('Last 3 hours');
  await expectSummaries(page, SUMMARIES_3H);
});

test("Another volume never shows the previous one's data", async ({ page }) => {
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  const drawer = findDrawer(page);
  const { root, name, scroller, labels, value, notes, tags, chip, dropdown } = drawer;
  await expectOrdersLoaded(page);
  await chooseRange(page, 'Last 24 hours');
  await expectSummaries(page, SUMMARIES_24H);
  await scroller.evaluate((element) => element.scrollTo(0, element.scrollHeight));

  await closeDrawer(page);
  const release = await delayAnswers(page, allOf(LEGACY));
  await openVolume(page, LEGACY);

  await expect(drawer.chartSkeletons).toHaveCount(2);
  expect(await scroller.evaluate((element) => element.scrollTop)).toBe(0);
  await expect(dropdown).toHaveText('Last 3 hours');
  await expect(labels).toHaveText(LABELS);
  for (const label of LABELS) {
    await expect(value(label)).toHaveText('');
    await expect(value(label).locator('.animate-skeleton')).toHaveCount(1);
  }
  await expect(name).toHaveText('');
  await expect(name.locator('.animate-skeleton')).toHaveCount(1);
  await expect(notes).toHaveText('Eligibility notes');
  await expect(notes.locator('.animate-skeleton')).toHaveCount(2);
  await expect(tags).toHaveText('Volume tags');
  await expect(tags.locator('.animate-skeleton')).toHaveCount(2);
  await expect(chip).toHaveCount(0);
  await expect(root).not.toContainText('orders-db-data');

  release();
  await expect(name).toHaveText('legacy-app-root');
  await expect(value('Utilization')).toHaveText('64%');
});

test('A volume opened again appears at once', async ({ page }) => {
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  await expectOrdersLoaded(page);
  await closeDrawer(page);

  // Never released, so what appears can only come from the cache.
  await delayAnswers(page, allOf(ORDERS));
  const requests = recordRequests(page);
  await openVolume(page, ORDERS);

  await expectOrdersLoaded(page);
  await expect(findDrawer(page).skeletons).toHaveCount(0);
  expect(requests).toEqual([]);
});

test('X and Escape close the drawer, the dimmed page does not', async ({ page }) => {
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  const { root, title, close, dropdown } = findDrawer(page);
  await expectOrdersLoaded(page);

  const other = await getBox(findLink(page, 'vol-03f9d2a6c81b47e05'));
  await page.mouse.click(other.x + 10, other.y + other.height / 2);
  // Longer than the drawer takes to slide out.
  await page.waitForTimeout(400);
  await expect(title).toHaveText(ORDERS);

  await dropdown.click();
  const list = page.getByRole('listbox');
  await expect(list).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(list).toHaveCount(0);
  await page.waitForTimeout(400);
  await expect(title).toHaveText(ORDERS);

  await page.keyboard.press('Escape');
  await expect(root).toHaveCount(0);

  await openVolume(page, ORDERS);
  await close.click();
  await expect(root).toHaveCount(0);
});

test('The keyboard stays in the drawer and returns to the table', async ({ page }) => {
  await page.goto('/fleet');
  const link = findLink(page, ORDERS);
  await expect(link).toBeVisible();
  await tabTo(page, link);
  await page.keyboard.press('Enter');
  const { root, close, dropdown, drawnCharts } = findDrawer(page);
  await expect(root).toBeFocused();
  await expectOrdersLoaded(page);

  const info = root.getByRole('button', { name: 'About No AutoScaler' });
  // After the last control, the first one again.
  const controls = [close, info, dropdown, drawnCharts.nth(0), drawnCharts.nth(1), close];
  for (const control of controls) {
    await page.keyboard.press('Tab');
    await expect(control).toBeFocused();
  }

  await page.keyboard.press('Escape');
  await expect(root).toHaveCount(0);
  await expect(link).toBeFocused();
});

test('Focus returns to the table when the Volume ID is gone', async ({ page }) => {
  await page.clock.install();
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  await expectOrdersLoaded(page);

  await leaveTab(page);
  await failAnswers(page, /\/api\/volumes$/);
  await returnToTab(page);
  await skipRetriesUntilVisible(page, page.locator('main').getByText("Couldn't load volumes"));

  await closeDrawer(page);
  await expect(page.getByRole('region', { name: 'Volume Review' })).toBeFocused();
});

test('The drawer slides in and out', async ({ page }) => {
  await page.goto('/fleet');
  await expect(findLink(page, ORDERS)).toBeVisible();
  const records = await page.evaluateHandle(() => {
    const transitions: unknown[] = [];
    const removedTexts: string[] = [];
    document.addEventListener('transitionrun', ({ target }) => {
      if (!(target instanceof HTMLElement)) return;
      const role = target.getAttribute('role');
      // The drawer and its backdrop; everything else is not part of the movement.
      if (role !== 'dialog' && role !== 'presentation') return;
      for (const { effect } of target.getAnimations()) {
        if (!(effect instanceof KeyframeEffect)) continue;
        const [from, to] = effect.getKeyframes();
        const property = role === 'dialog' ? 'translate' : 'opacity';
        const { duration } = effect.getTiming();
        transitions.push({ role, from: from?.[property], to: to?.[property], duration });
      }
    });
    new MutationObserver((mutations) => {
      for (const node of mutations.flatMap(({ removedNodes }) => [...removedNodes])) {
        if (!(node instanceof Element)) continue;
        const drawer = node.matches('[role=dialog]') ? node : node.querySelector('[role=dialog]');
        if (drawer) removedTexts.push(drawer.textContent);
      }
    }).observe(document.body, { childList: true, subtree: true });
    return { transitions, removedTexts };
  });
  const takeTransitions = () => records.evaluate(({ transitions }) => transitions.splice(0));
  const { root } = findDrawer(page);

  await openVolume(page, ORDERS);
  await expectOrdersLoaded(page);
  const opening = await takeTransitions();
  expect(opening).toHaveLength(2);
  expect(opening).toContainEqual({ role: 'dialog', from: '100%', to: 'none', duration: 200 });
  expect(opening).toContainEqual({ role: 'presentation', from: '0', to: '1', duration: 200 });
  await expect.poll(async () => (await getBox(root)).x).toBe(1012);

  await closeDrawer(page);
  const closing = await takeTransitions();
  expect(closing).toHaveLength(2);
  expect(closing).toContainEqual({ role: 'dialog', from: 'none', to: '100%', duration: 200 });
  expect(closing).toContainEqual({ role: 'presentation', from: '1', to: '0', duration: 200 });
  // What it showed at the moment it left the page.
  expect(await records.evaluate(({ removedTexts }) => removedTexts)).toEqual([
    expect.stringMatching(/orders-db-data.*prod-ng-general.*payments.*Usage \(GiB\)/),
  ]);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openVolume(page, ORDERS);
  expect((await getBox(root)).x).toBe(1012);
  await closeDrawer(page);
  expect(await takeTransitions()).toEqual([]);
});

test('A volume opened while the drawer slides out starts fresh', async ({ page }) => {
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  const { root, title, scroller, dropdown } = findDrawer(page);
  await expectOrdersLoaded(page);
  await chooseRange(page, 'Last 24 hours');
  await expectSummaries(page, SUMMARIES_24H);
  await scroller.evaluate((element) => element.scrollTo(0, element.scrollHeight));

  // Both in the page, so that the drawer cannot finish in between.
  await findLink(page, LEGACY).evaluate(async (link) => {
    if (!(link instanceof HTMLElement)) throw new Error('Not a link');
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
    document.activeElement?.dispatchEvent(escape);
    await new Promise(requestAnimationFrame);
    if (!document.querySelector('[role=dialog][data-ending-style]')) throw new Error('Not closing');
    link.focus();
    link.click();
  });

  await expect(title).toHaveText(LEGACY);
  await expect(dropdown).toHaveText('Last 3 hours');
  expect(await scroller.evaluate((element) => element.scrollTop)).toBe(0);
  await expect(root).toBeFocused();
  await closeDrawer(page);
  await expect(findLink(page, LEGACY)).toBeFocused();
});

test("The drawer has the design's sizes and wraps long text", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/fleet');
  await openVolume(page, REVIEWED);
  const { root, title, name, close, scroller, tags, drawnCharts, findCard } = findDrawer(page);
  await expect(drawnCharts).toHaveCount(2);
  await expect.poll(async () => (await getBox(root)).x).toBe(1012);
  expect(await getBox(root)).toEqual({ x: 1012, y: 0, width: 428, height: 900 });

  const upper = await getBox(findCard('Utilization (%)'));
  const lower = await getBox(findCard('Usage (GiB)'));
  expect([upper.height, lower.height]).toEqual([160, 160]);
  expect(lower.y - (upper.y + upper.height)).toBeCloseTo(12);

  for (const text of [name, tags.getByText(LONG_NAME, { exact: true })]) {
    await expect(text).toHaveText(LONG_NAME);
    const { lines, isCutOff } = await text.evaluate((element) => ({
      lines: element.clientHeight / Number.parseFloat(getComputedStyle(element).lineHeight),
      isCutOff:
        element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight,
    }));
    expect(lines).toBeGreaterThan(1);
    expect(isCutOff).toBe(false);
  }

  const fixed = [await getBox(title), await getBox(name), await getBox(close)];
  await scroller.evaluate((element) => element.scrollTo(0, element.scrollHeight));
  expect(await scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect([await getBox(title), await getBox(name), await getBox(close)]).toEqual(fixed);
  const getOverflow = () => scroller.evaluate((node) => node.scrollWidth - node.clientWidth);
  expect(await getOverflow()).toBe(0);

  await page.setViewportSize({ width: 800, height: 900 });
  await expect.poll(() => getBox(root)).toEqual({ x: 372, y: 0, width: 428, height: 900 });
  expect(await getOverflow()).toBe(0);
});

test.describe('in another time zone', () => {
  test.use({
    timezoneId: 'Asia/Kolkata',
    // The dates as supplied: at 22:41 UTC it is already the next day in this time zone.
    // eslint-disable-next-line no-empty-pattern -- Playwright requires a destructured argument
    volumes: async ({}, use) => use(testVolumes(TEST_NOW)),
  });

  test('Dates are UTC calendar dates', async ({ page }) => {
    await page.goto('/fleet');
    await openVolume(page, LEGACY);

    const { value, findCard } = findDrawer(page);
    await expect(value('Last attached (UTC)')).toHaveText('10 Feb 2026');
    for (const card of [findCard('Utilization (%)'), findCard('Usage (GiB)')]) {
      await expect(card.getByText('UTC', { exact: true })).toHaveCount(1);
    }
  });
});

test('The details fail and recover', async ({ page }) => {
  await page.clock.install();
  const attempts = await failAnswers(page, detailsOf(ORDERS));
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  const { root, title, name, close, labels, value, notes, tags, skeletons, alert, retry } =
    findDrawer(page);
  await expect.poll(() => attempts.count).toBe(2);
  await expect(value('Region').locator('.animate-skeleton')).toBeVisible();
  await expect(alert).toHaveCount(0);

  await skipRetriesUntilVisible(page, alert);
  expect(attempts.count).toBe(4);
  await expect(alert).toHaveText("Couldn't load volume detailsRetry");
  await expect(retry).toHaveCount(1);
  for (const part of [labels, notes, tags, skeletons]) await expect(part).toHaveCount(0);
  await expect(title).toHaveText(ORDERS);
  await expect(name).toHaveText('');
  await expectSummaries(page, SUMMARIES_3H);
  await chooseRange(page, 'Last 24 hours');
  await expectSummaries(page, SUMMARIES_24H);
  await close.click();
  await expect(root).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Volume view' }).click();
  await page.getByRole('option', { name: /^All Volumes/ }).click();

  // Opening a volume again after an error loads it again, with its automatic retries.
  await openVolume(page, ORDERS);
  await skipRetriesUntilVisible(page, alert);
  await page.unroute(detailsOf(ORDERS));
  const release = await delayAnswers(page, detailsOf(ORDERS));
  await retry.click();
  await expect(value('Region').locator('.animate-skeleton')).toBeVisible();
  await expect(name.locator('.animate-skeleton')).toBeVisible();
  await expect(alert).toHaveCount(0);

  release();
  await expect(name).toHaveText('orders-db-data');
  await expectOrdersLoaded(page);
});

test('The charts fail and recover', async ({ page }) => {
  await page.clock.install();
  const attempts = await failAnswers(page, samplesOf(ORDERS));
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  const { value, scroller, charts, dropdown, chartSkeletons, alert, retry } = findDrawer(page);
  await expect.poll(() => attempts.count).toBe(2);
  await expect(value('Utilization')).toHaveText('12%');
  await expect(chartSkeletons).toHaveCount(2);
  await expect(alert).toHaveCount(0);
  const getHeight = () => scroller.evaluate((element) => element.scrollHeight);
  const height = await getHeight();

  await skipRetriesUntilVisible(page, alert);
  expect(attempts.count).toBe(4);
  await expect(alert).toHaveText("Couldn't load utilizationRetry");
  await expect(retry).toHaveCount(1);
  expect((await getBox(alert)).height).toBe(332);
  expect(await getHeight()).toBe(height);
  await expect(value('Utilization')).toHaveText('12%');
  await expect(charts.getByRole('heading', { name: 'Utilization over time' })).toBeVisible();
  await expect(dropdown).toBeEnabled();

  await page.unroute(samplesOf(ORDERS));
  const release = await delayAnswers(page, samplesOf(ORDERS));
  await retry.click();
  await expect(chartSkeletons).toHaveCount(2);
  await expect(alert).toHaveCount(0);

  release();
  await expectSummaries(page, SUMMARIES_3H);
  expect(await getHeight()).toBe(height);
});

test('A volume that does not exist', async ({ page }) => {
  await answerNotFound(page, allOf(ORDERS));
  await page.goto('/fleet');
  const requests = recordRequests(page);
  await openVolume(page, ORDERS);

  const { root, name, scroller, close, retry, notFound } = findDrawer(page);
  await expect(scroller).toHaveText('Volume not found');
  await expect(notFound).toHaveCount(1);
  await expect(name).toHaveText('');
  await expect(retry).toHaveCount(0);
  // Longer than the pause before a first automatic retry.
  await page.waitForTimeout(1500);
  expect(requests.filter((url) => detailsOf(ORDERS).test(url))).toHaveLength(1);
  expect(requests.filter((url) => samplesOf(ORDERS).test(url))).toHaveLength(1);
  await close.click();
  await expect(root).toHaveCount(0);
});

test('A volume that disappears while it is open', async ({ page }) => {
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  await expectOrdersLoaded(page);

  await leaveTab(page);
  await answerNotFound(page, allOf(ORDERS));
  await returnToTab(page);

  const { name, scroller, retry } = findDrawer(page);
  await expect(scroller).toHaveText('Volume not found');
  await expect(name).toHaveText('');
  await expect(retry).toHaveCount(0);
});

test('Returning to the tab refreshes the drawer silently', async ({ page }) => {
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  await expectOrdersLoaded(page);
  const { value, scroller, tags, skeletons } = findDrawer(page);
  await tags.evaluate((element) => element.scrollIntoView({ block: 'start' }));
  const getScrollTop = () => scroller.evaluate((element) => element.scrollTop);
  const scrollTop = await getScrollTop();
  expect(scrollTop).toBeGreaterThan(0);

  await leaveTab(page);
  const answer = await (await page.request.get(`/api/volumes/${ORDERS}`)).json();
  const release = await delayAnswers(page, detailsOf(ORDERS), { ...answer, utilizationPct: 13 });
  const refreshes = Promise.all([
    page.waitForRequest(detailsOf(ORDERS)),
    page.waitForResponse(samplesOf(ORDERS, '3h')),
  ]);
  await returnToTab(page);
  await refreshes;
  await expectOrdersLoaded(page);
  await expect(skeletons).toHaveCount(0);

  release();
  await expect(value('Utilization')).toHaveText('13%');
  expect(await getScrollTop()).toBe(scrollTop);
});

test('A failed refresh replaces the details with the error', async ({ page }) => {
  await page.clock.install();
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  await expectOrdersLoaded(page);

  await leaveTab(page);
  const attempts = await failAnswers(page, detailsOf(ORDERS));
  await returnToTab(page);
  const { labels, name, skeletons, alert } = findDrawer(page);
  await expect.poll(() => attempts.count).toBe(2);
  await expectOrdersLoaded(page);
  await expect(skeletons).toHaveCount(0);

  await skipRetriesUntilVisible(page, alert);
  expect(attempts.count).toBe(4);
  await expect(alert).toHaveText("Couldn't load volume detailsRetry");
  await expect(labels).toHaveCount(0);
  await expect(name).toHaveText('');
  await expectSummaries(page, SUMMARIES_3H);
});

test('Reloading the page closes the drawer', async ({ page }) => {
  await page.goto('/fleet');
  await openVolume(page, ORDERS);

  await page.reload();

  await expect(findLink(page, ORDERS)).toBeVisible();
  await expect(findDrawer(page).root).toHaveCount(0);
});

test('A crash in the details stays inside the drawer', async ({ page }) => {
  await page.route(detailsOf(ORDERS), (route) => route.fulfill({ json: null }));
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  const { title, name, close, scroller, value, retry } = findDrawer(page);
  await expect(scroller).toHaveText('Something went wrongRetry');
  await expect(title).toHaveText(ORDERS);
  await expect(close).toBeVisible();

  await closeDrawer(page);
  await openVolume(page, LEGACY);
  await expect(name).toHaveText('legacy-app-root');
  await expect(value('Utilization')).toHaveText('64%');

  await closeDrawer(page);
  await openVolume(page, ORDERS);
  await expect(scroller).toHaveText('Something went wrongRetry');
  await page.unroute(detailsOf(ORDERS));
  const release = await delayAnswers(page, allOf(ORDERS));
  await retry.click();
  await expect(value('Region').locator('.animate-skeleton')).toBeVisible();
  await expect(name.locator('.animate-skeleton')).toBeVisible();
  await expect(findDrawer(page).chartSkeletons).toHaveCount(2);

  release();
  await expect(name).toHaveText('orders-db-data');
  await expectOrdersLoaded(page);
});

test('A crash in the charts leaves the details alone', async ({ page }) => {
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  await expectOrdersLoaded(page);
  const { value, charts, dropdown, chartSkeletons, alert, retry } = findDrawer(page);
  await page.route(samplesOf(ORDERS, '24h'), (route) => route.fulfill({ json: null }));
  await chooseRange(page, 'Last 24 hours');

  await expect(alert).toHaveText('Something went wrongRetry');
  await expect(charts).toHaveCount(0);
  await expect(dropdown).toHaveCount(0);
  await expect(value('Utilization')).toHaveText('12%');

  await page.unroute(samplesOf(ORDERS, '24h'));
  const release = await delayAnswers(page, samplesOf(ORDERS));
  await retry.click();
  await expect(chartSkeletons).toHaveCount(2);
  await expect(dropdown).toHaveText('Last 3 hours');

  release();
  await expectSummaries(page, SUMMARIES_3H);
});
