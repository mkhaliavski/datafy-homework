import type { Locator, Page } from '@playwright/test';
import { TEST_NOW, testVolumes } from '../src/server/tests/testVolumes.ts';
import { expect, test } from './fixtures.ts';
import {
  delayAnswers,
  failAnswers,
  leaveTab,
  returnToTab,
  skipRetriesUntilVisible,
} from './helpers.ts';

const ALL = /\/api\/volumes$/;
const SUPPORTED = /\/api\/volumes\?eligibility=Supported$/;
const ANY_VIEW = /\/api\/volumes(\?|$)/;

const sampleVolumes = testVolumes(TEST_NOW);
const [firstVolume] = sampleVolumes;
if (!firstVolume) throw new Error('The sample data is empty');

function findTable(page: Page) {
  const table = page.getByRole('table');
  return {
    table,
    /** The element that scrolls the rows. */
    scroller: page.locator('div:has(> table)'),
    header: table.getByRole('columnheader', { name: 'Volume', exact: true }),
    /** Every volume row has a link; skeletons and messages have none. */
    rows: table.getByRole('row').filter({ has: page.getByRole('button', { name: /^vol-/ }) }),
    row: (text: string) => table.getByRole('row').filter({ hasText: text }),
    skeleton: table.locator('.animate-skeleton'),
    dropdown: page.getByRole('combobox', { name: 'Volume view' }),
    line: page.getByText(/^(1 - \d+ out of \d+|0) volumes?$/),
    footer: page.getByText(
      "Reviews don't change a volume's eligibility or AutoScale status, and change nothing in AWS.",
    ),
    error: table.getByText("Couldn't load volumes"),
    retry: table.getByRole('button', { name: 'Retry' }),
  };
}

async function chooseView(page: Page, name: string) {
  await findTable(page).dropdown.click();
  // Anchored, because "Unsupported" contains "Supported".
  await page.getByRole('option', { name: new RegExp(`^${name}`) }).click();
}

async function scrollToEnd(area: Locator) {
  await area.evaluate((element) => element.scrollTo({ top: element.scrollHeight }));
}

/** How far the page can scroll. */
const getPageOverflow = (page: Page) =>
  page.getByRole('main').evaluate((node) => node.scrollHeight - node.clientHeight);

const getScrollTop = (area: Locator) => area.evaluate((element) => element.scrollTop);

async function getBox(element: Locator) {
  const box = await element.boundingBox();
  if (!box) throw new Error('The element is not on screen');
  return box;
}

async function tabTo(page: Page, target: Locator) {
  await expect(async () => {
    await page.keyboard.press('Tab');
    await expect(target).toBeFocused({ timeout: 50 });
  }).toPass({ intervals: [0] });
}

test('The table lists every volume', async ({ page }) => {
  await page.goto('/fleet');

  const { table, rows, dropdown, line, footer } = findTable(page);
  await expect(rows).toHaveCount(12);
  await expect(table.getByRole('columnheader')).toHaveText([
    'Volume',
    'Instance ID',
    'Current Size',
    'Utilization',
    'Eligibility',
    'AutoScale status',
    'Review status',
  ]);
  await expect(dropdown).toHaveText('All Volumes (12)');
  await expect(line).toHaveText('1 - 12 out of 12 volumes');
  await expect(rows.first().getByRole('cell')).toHaveText([
    'vol-0a1b2c3d4e5f60718orders-db-data',
    'i-0b7e1c9a2d4f58601',
    '1,000 GiB',
    '12%',
    'Supported',
    'No AutoScaler',
    'Needs review',
  ]);
  expect((await getBox(footer)).y).toBeGreaterThan((await getBox(table)).y);
});

test('Choosing a filter changes the rows and the result line', async ({ page }) => {
  await page.goto('/fleet');
  const { rows, dropdown, line } = findTable(page);
  await expect(rows).toHaveCount(12);

  await dropdown.click();
  await expect(page.getByRole('option')).toHaveText([
    'All Volumes (12)',
    'Supported (4)',
    'Pending Setup (3)',
    'Unsupported (5)',
  ]);
  await page.getByRole('option', { name: 'Pending Setup' }).click();

  await expect(rows).toHaveText([/logs-archive/, /Finance Reconciliation/, /build-cache-eu/]);
  await expect(line).toHaveText('1 - 3 out of 3 volumes');
});

test.describe('without Unsupported volumes', () => {
  const volumes = sampleVolumes.filter((volume) => volume.eligibility !== 'Unsupported');
  // Playwright would read a bare array of several objects as its own [value, options] pair.
  test.use({ volumes: [volumes, { scope: 'test' }] });

  test('No volume matches the filter', async ({ page }) => {
    await page.goto('/fleet');
    const { table, header, rows, dropdown, line } = findTable(page);
    await expect(rows).toHaveCount(7);
    await chooseView(page, 'Unsupported');

    await expect(table.getByText('No volumes match this view')).toBeVisible();
    await expect(header).toBeVisible();
    await expect(line).toHaveText('0 volumes');
    await expect(dropdown).toHaveText('Unsupported (0)');
  });
});

test.describe('with no volumes', () => {
  test.use({ volumes: [] });

  test('The account has no volumes', async ({ page }) => {
    await page.goto('/fleet');
    const { table, header, dropdown, line } = findTable(page);
    const message = table.getByText('No volumes in this account');
    await expect(message).toBeVisible();
    await expect(header).toBeVisible();
    await expect(line).toHaveText('0 volumes');

    await chooseView(page, 'Supported');
    await expect(dropdown).toHaveText('Supported (0)');
    await expect(message).toBeVisible();
    await expect(header).toBeVisible();
    await expect(line).toHaveText('0 volumes');
  });

  test('An empty table does not make the page scroll', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fleet');
    const { table, footer } = findTable(page);
    await expect(table.getByText('No volumes in this account')).toBeVisible();

    await expect(footer).toBeInViewport({ ratio: 1 });
    expect(await getPageOverflow(page)).toBe(0);
  });
});

test.describe('with one volume', () => {
  test.use({ volumes: [firstVolume] });

  test('A single result is written in the singular', async ({ page }) => {
    await page.goto('/fleet');

    await expect(findTable(page).line).toHaveText('1 - 1 out of 1 volume');
  });
});

test('Long and missing values are readable', async ({ page }) => {
  await page.goto('/fleet');
  const { row } = findTable(page);
  const name = page.getByText(
    'Finance Reconciliation Batch Staging Volume with Extended Retention and Multi-Region Replication Window',
    { exact: true },
  );
  await expect(name).toBeVisible();
  const text = await name.evaluate((element) => ({
    lines: element.clientHeight / Number.parseFloat(getComputedStyle(element).lineHeight),
    isCutOff: element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight,
  }));
  expect(text.lines).toBeGreaterThan(1);
  expect(text.isCutOff).toBe(false);

  const unnamed = row('vol-0c47e8b15a2d9f630').getByRole('cell');
  await expect(unnamed.nth(0)).toContainText('No Name tag');
  await expect(unnamed.nth(3)).toHaveText('N/A');

  const getFill = (element: Locator) =>
    element.evaluate((node) => getComputedStyle(node).backgroundColor);
  const chip = unnamed.nth(1).getByText('i-016028f8aba60b878');
  const missing = row('dev-sandbox-02').getByRole('cell').nth(1);
  await expect(missing).toHaveText('N/A');
  // The blue chip is an element of its own inside the cell; "N/A" is plain text.
  expect(await getFill(chip)).toBe('rgb(232, 238, 254)');
  await expect(missing.locator('*')).toHaveCount(0);
});

test("The columns have the design's widths", async ({ page }) => {
  await page.goto('/fleet');
  const { table, rows } = findTable(page);
  const getShares = () =>
    table.getByRole('columnheader').evaluateAll((cells) => {
      const widths = cells.map((cell) => cell.getBoundingClientRect().width);
      const total = widths.reduce((sum, width) => sum + width, 0);
      return widths.map((width) => Math.round((width / total) * 100));
    });
  const shares = [24, 15, 11, 10, 13, 15, 12];

  await expect(rows).toHaveCount(12);
  expect(await getShares()).toEqual(shares);
  await chooseView(page, 'Unsupported');
  await expect(rows).toHaveCount(5);
  expect(await getShares()).toEqual(shares);
});

test('Only the Name tag and the AutoScale status wrap', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto('/fleet');
  const { rows } = findTable(page);
  await expect(rows).toHaveCount(12);

  const values = rows.locator('td:first-child button, td:not(:first-child, :nth-child(6))');
  await expect(values).toHaveCount(12 * 6);
  const broken = await values.evaluateAll((elements) =>
    elements
      .filter((element) => {
        const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const range = document.createRange();
        const isCutOff = [element, ...element.querySelectorAll('span')].some(
          (part) => part.clientWidth > 0 && part.scrollWidth > part.clientWidth,
        );
        let wraps = false;
        while (texts.nextNode()) {
          range.selectNodeContents(texts.currentNode);
          wraps ||= range.getClientRects().length > 1;
        }
        return wraps || isCutOff;
      })
      .map((element) => element.textContent),
  );
  expect(broken).toEqual([]);

  const brokenStatuses = await rows.locator('td:nth-child(6)').evaluateAll((cells) =>
    cells
      .filter((cell) => {
        const text = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT).nextNode();
        if (!text?.textContent) return true;
        const range = document.createRange();
        const breaksWord = [...text.textContent.matchAll(/\S+/g)].some(({ 0: word, index }) => {
          range.setStart(text, index);
          range.setEnd(text, index + word.length);
          return range.getClientRects().length > 1;
        });
        return breaksWord || cell.scrollWidth > cell.clientWidth;
      })
      .map((cell) => cell.textContent),
  );
  expect(brokenStatuses).toEqual([]);
});

test('A Volume ID can be reached and named by keyboard', async ({ page }) => {
  await page.goto('/fleet');
  const { rows, table } = findTable(page);
  await expect(rows).toHaveCount(12);

  const link = table.getByRole('button', { name: 'vol-0a1b2c3d4e5f60718', exact: true });
  await tabTo(page, link);
  await expect(link).toHaveCSS('outline-style', 'solid');
  await expect(link).toHaveCSS('outline-width', '2px');
});

test('The info icon repeats the status', async ({ page }) => {
  await page.goto('/fleet');
  const icon = findTable(page).row('legacy-app-root').getByRole('button', { name: 'About Boot Volume' });
  const tooltip = page.getByRole('dialog');

  await icon.hover();
  await expect(tooltip).toHaveText('Boot Volume');
  await page.getByRole('heading', { name: 'Fleet Manager' }).hover();
  await expect(tooltip).toHaveCount(0);

  await tabTo(page, icon);
  await page.keyboard.press('Enter');
  await expect(tooltip).toHaveText('Boot Volume');
});

test.describe('with an unknown AutoScale status', () => {
  test.use({ volumes: [{ ...firstVolume, autoscaleStatus: 'Something New' }] });

  test('An unknown AutoScale status is shown as it arrives', async ({ page }) => {
    await page.goto('/fleet');
    const { rows } = findTable(page);
    await expect(rows.getByRole('cell').nth(5)).toHaveText('Something New');

    await rows.getByRole('button', { name: 'About Something New' }).hover();
    await expect(page.getByRole('dialog')).toHaveText('Something New');
  });
});

test('A long list fills the rest of the window and keeps its header', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await page.goto('/fleet');
  const { rows, scroller, header, dropdown, line, footer } = findTable(page);
  await expect(rows).toHaveCount(12);

  const main = page.getByRole('main');
  expect(await main.evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0);
  for (const part of [dropdown, header, line, footer]) {
    await expect(part).toBeInViewport({ ratio: 1 });
  }
  const headerBox = await getBox(header);
  const area = await getBox(scroller);
  const firstRow = await getBox(rows.first());
  expect(firstRow.y + firstRow.height).toBeLessThanOrEqual(area.y + area.height);
  // Only the page's padding and the footer's own lie below the footer text.
  const footerBox = await getBox(footer);
  expect(1200 - (footerBox.y + footerBox.height)).toBeLessThan(40);

  await scrollToEnd(scroller);
  expect(await getScrollTop(scroller)).toBeGreaterThan(0);
  await expect(rows.last()).toContainText('jenkins-agent-root');
  await expect(rows.last()).toBeInViewport({ ratio: 1 });
  expect(await getBox(header)).toEqual(headerBox);
});

test('A short window scrolls the page instead of squeezing the table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/fleet');
  const { rows, scroller, header, line, footer } = findTable(page);
  await expect(rows).toHaveCount(12);
  // The frame around the scrolling rows and the footer.
  expect((await getBox(scroller.locator('..'))).height).toBe(450);

  await scrollToEnd(page.getByRole('main'));
  for (const part of [header, rows.nth(0), rows.nth(4), line, footer]) {
    await expect(part).toBeInViewport({ ratio: 1 });
  }
});

test('A short list makes a short table', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto('/fleet');
  const { rows, scroller, header, dropdown } = findTable(page);
  await expect(rows).toHaveCount(12);
  const frame = scroller.locator('..');
  const dropdownBefore = (await getBox(dropdown)).y;
  const frameBefore = await getBox(frame);
  await scrollToEnd(scroller);
  expect(await getScrollTop(scroller)).toBeGreaterThan(0);

  await chooseView(page, 'Pending Setup');
  await expect(rows).toHaveCount(3);
  expect(await getScrollTop(scroller)).toBe(0);
  const area = await getBox(scroller);
  const lastRow = await getBox(rows.last());
  // The footer with the result line starts where the scrolling area ends.
  expect(area.y + area.height).toBeCloseTo(lastRow.y + lastRow.height, 0);
  expect((await getBox(frame)).height).toBeLessThan(frameBefore.height);
  await expect(header).toBeInViewport({ ratio: 1 });
  expect((await getBox(dropdown)).y).toBe(dropdownBefore);

  await chooseView(page, 'All Volumes');
  await expect(rows).toHaveCount(12);
  expect(await getScrollTop(scroller)).toBe(0);
  expect(await getBox(frame)).toEqual(frameBefore);
  expect((await getBox(dropdown)).y).toBe(dropdownBefore);
});

test('A short list leaves no empty space below it', async ({ page }) => {
  // Too low for any table, so the page always scrolls and its end shows what is below the table.
  await page.setViewportSize({ width: 1440, height: 600 });
  await page.goto('/fleet');
  const { rows, scroller } = findTable(page);
  await expect(rows).toHaveCount(12);
  await chooseView(page, 'Pending Setup');
  await expect(rows).toHaveCount(3);

  await scrollToEnd(page.getByRole('main'));
  const frame = await getBox(scroller.locator('..'));
  // Only the page's padding.
  expect(600 - (frame.y + frame.height)).toBeCloseTo(24, 0);
  expect(await scroller.evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0);
});

// In 'A short list makes a short table', a short list cannot scroll, so the browser itself returns it to the top.
test.describe('with many Unsupported volumes', () => {
  const copies = sampleVolumes.map((volume) => ({ ...volume, id: `${volume.id}-copy` }));
  test.use({ volumes: [[...sampleVolumes, ...copies], { scope: 'test' }] });

  test('A new filter starts at its first row when its rows also overflow', async ({ page }) => {
    await page.goto('/fleet');
    const { rows, scroller } = findTable(page);
    await expect(rows).toHaveCount(24);
    await scrollToEnd(scroller);
    expect(await getScrollTop(scroller)).toBeGreaterThan(0);

    await chooseView(page, 'Unsupported');
    await expect(rows).toHaveCount(10);
    expect(await getScrollTop(scroller)).toBe(0);
    await scrollToEnd(scroller);
    expect(await getScrollTop(scroller)).toBeGreaterThan(0);
  });
});

test('A narrow window keeps the Volume column in place', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto('/fleet');
  const { table, rows, scroller } = findTable(page);
  await expect(rows).toHaveCount(12);
  const link = rows.first().getByRole('button', { name: /^vol-/ });
  await link.scrollIntoViewIfNeeded();
  const before = await getBox(link);
  const reviewStatus = table.getByRole('columnheader', { name: 'Review status' });
  await expect(reviewStatus).not.toBeInViewport();

  await scroller.evaluate((element) => element.scrollTo({ left: element.scrollWidth }));

  await expect(reviewStatus).toBeInViewport({ ratio: 1 });
  expect(await getBox(link)).toEqual(before);
  // Clicks reach the link, so no other column covers it.
  await link.click({ trial: true });
  for (const area of [page.getByRole('main'), page.locator('html')]) {
    expect(await area.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  }
});

test('Decorative controls do nothing', async ({ page }) => {
  await page.goto('/fleet');
  await expect(findTable(page).rows).toHaveCount(12);
  await expect(page.getByText('10', { exact: true })).toBeVisible();
  const main = page.getByRole('main');
  const before = await main.innerHTML();
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));

  for (const name of ['Volume Review', 'Filters']) {
    await tabTo(page, main.getByRole('button', { name, exact: true }));
    await page.keyboard.press('Enter');
  }

  expect(await main.innerHTML()).toBe(before);
  expect(requests).toEqual([]);
});

test('A new filter never shows the old rows', async ({ page }) => {
  await page.goto('/fleet');
  const { header, rows, skeleton, dropdown, line } = findTable(page);
  await expect(rows).toHaveCount(12);

  const release = await delayAnswers(page, SUPPORTED);
  await chooseView(page, 'Supported');
  await expect(skeleton.first()).toBeVisible();
  // Five rows of seven columns.
  await expect(skeleton).toHaveCount(5 * 7);
  await expect(header).toBeVisible();
  await expect(rows).toHaveCount(0);
  await expect(line).toHaveCount(0);
  await expect(dropdown).toHaveText('Supported');

  release();
  await expect(rows).toHaveCount(4);
  await expect(skeleton).toHaveCount(0);
  await expect(dropdown).toHaveText('Supported (4)');
});

test('A filter visited before appears at once', async ({ page }) => {
  await page.clock.install();
  await page.goto('/fleet');
  const { rows, skeleton } = findTable(page);
  await expect(rows).toHaveCount(12);
  await chooseView(page, 'Supported');
  await expect(rows).toHaveCount(4);

  const requests: string[] = [];
  page.on('request', (request) => {
    if (ANY_VIEW.test(request.url())) requests.push(request.url());
  });
  await chooseView(page, 'All Volumes');
  await expect(rows).toHaveCount(12);
  await chooseView(page, 'Supported');
  await expect(rows).toHaveCount(4);
  expect(requests).toEqual([]);

  await page.clock.fastForward('01:01');
  // Never released, so the rows can only come from the cache.
  await delayAnswers(page, ANY_VIEW);
  const refresh = page.waitForRequest(ALL);
  await chooseView(page, 'All Volumes');
  await refresh;
  await expect(rows).toHaveCount(12);
  await expect(skeleton).toHaveCount(0);
  expect(requests).toHaveLength(1);
});

test('Returning to the tab refreshes the table silently', async ({ page }) => {
  await page.goto('/fleet');
  const { rows, row, scroller, skeleton } = findTable(page);
  await expect(rows).toHaveCount(12);
  await scrollToEnd(scroller);
  const scrollTop = await getScrollTop(scroller);
  expect(scrollTop).toBeGreaterThan(0);

  await leaveTab(page);
  const answer = await (await page.request.get('/api/volumes')).json();
  answer.rows.at(-1).reviewed = true;
  const release = await delayAnswers(page, ALL, answer);
  const refresh = page.waitForRequest(ALL);
  await returnToTab(page);
  await refresh;
  await expect(row('jenkins-agent-root')).toContainText('Needs review');
  await expect(rows).toHaveCount(12);
  await expect(skeleton).toHaveCount(0);

  release();
  await expect(row('jenkins-agent-root')).toContainText('Reviewed');
  expect(await getScrollTop(scroller)).toBe(scrollTop);
});

test('The table fails to load and recovers', async ({ page }) => {
  await page.clock.install();
  const attempts = await failAnswers(page, ALL);
  await page.goto('/fleet');
  const { header, rows, skeleton, dropdown, line, error, retry } = findTable(page);
  await expect.poll(() => attempts.count).toBe(2);
  await expect(skeleton.first()).toBeVisible();
  await expect(error).toHaveCount(0);

  await skipRetriesUntilVisible(page, error);
  expect(attempts.count).toBe(4);
  await expect(header).toBeVisible();
  await expect(line).toHaveCount(0);
  await expect(page.getByText('10', { exact: true })).toBeVisible();
  await dropdown.click();
  await expect(page.getByRole('option')).toHaveText([
    'All Volumes',
    'Supported',
    'Pending Setup',
    'Unsupported',
  ]);
  await page.keyboard.press('Escape');

  await page.unroute(ALL);
  const release = await delayAnswers(page, ALL);
  await retry.click();
  await expect(skeleton.first()).toBeVisible();
  await expect(error).toHaveCount(0);

  release();
  await expect(rows).toHaveCount(12);
});

test('A failed refresh replaces the rows with the error', async ({ page }) => {
  await page.clock.install();
  await page.goto('/fleet');
  const { rows, skeleton, dropdown, line, error, retry } = findTable(page);
  await expect(rows).toHaveCount(12);

  await leaveTab(page);
  const attempts = await failAnswers(page, ALL);
  await returnToTab(page);
  await expect.poll(() => attempts.count).toBe(2);
  await expect(rows).toHaveCount(12);
  await expect(skeleton).toHaveCount(0);

  await skipRetriesUntilVisible(page, error);
  expect(attempts.count).toBe(4);
  await expect(retry).toBeVisible();
  await expect(rows).toHaveCount(0);
  await expect(line).toHaveCount(0);
  await expect(dropdown).toHaveText('All Volumes');
});

test('Reloading the page returns to All Volumes', async ({ page }) => {
  await page.goto('/fleet');
  const { rows, dropdown } = findTable(page);
  await expect(rows).toHaveCount(12);
  await chooseView(page, 'Supported');
  await expect(rows).toHaveCount(4);

  await page.reload();
  await expect(dropdown).toHaveText('All Volumes (12)');
  await expect(rows).toHaveCount(12);
});

test('A crash stays inside the table', async ({ page }) => {
  await page.goto('/fleet');
  const { table, rows, skeleton, dropdown } = findTable(page);
  await expect(rows).toHaveCount(12);
  await page.route(SUPPORTED, (route) => route.fulfill({ json: {} }));
  await chooseView(page, 'Supported');

  const crash = page.getByRole('alert');
  await expect(crash).toHaveText('Something went wrongRetry');
  await expect(table).toHaveCount(0);
  await expect(dropdown).toHaveCount(0);
  await expect(page.getByText('10', { exact: true })).toBeVisible();

  await page.unroute(SUPPORTED);
  const release = await delayAnswers(page, ALL);
  await crash.getByRole('button', { name: 'Retry' }).click();
  await expect(skeleton.first()).toBeVisible();
  await expect(dropdown).toHaveText('All Volumes');

  release();
  await expect(rows).toHaveCount(12);
  await expect(crash).toHaveCount(0);
});
