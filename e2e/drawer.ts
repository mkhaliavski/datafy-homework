import { expect, type Page } from '@playwright/test';

export const ORDERS = 'vol-0a1b2c3d4e5f60718';
export const LEGACY = 'vol-0b6e4d1a7c9f32850';
export const REVIEWED = 'vol-05a9c1d7e3b48f260';
export const LONG_NAME =
  'Finance Reconciliation Batch Staging Volume with Extended Retention and Multi-Region Replication Window';

export const detailsOf = (id: string) => new RegExp(`/api/volumes/${id}$`);
export const samplesOf = (id: string, range = '') =>
  new RegExp(`/api/volumes/${id}/utilization\\?range=${range}`);
export const allOf = (id: string) => new RegExp(`/api/volumes/${id}`);

export const SUMMARIES_3H = [
  'Utilization, last 3 hours: latest 12%, lowest 12%, highest 14%.',
  'Usage, last 3 hours: latest 120 GiB, lowest 120 GiB, highest 140 GiB.',
];
export const SUMMARIES_24H = [
  'Utilization, last 24 hours: latest 12%, lowest 8%, highest 14%.',
  'Usage, last 24 hours: latest 120 GiB, lowest 80 GiB, highest 140 GiB.',
];

export const LABELS = [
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

export function findDrawer(page: Page) {
  // A toast has the same role, inside the region of notifications.
  const root = page.getByRole('dialog').and(page.locator(':not([role=region] *)'));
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
    form: root.locator('form'),
    noteInput: root.getByRole('textbox', { name: 'Review note' }),
    counter: root.getByText(/^\d+ \/ 500$/),
    saveButton: root.getByRole('button', { name: 'Save review' }),
    /** The section with the saved review. */
    review: root.getByRole('region', { name: 'Review', exact: true }),
  };
}

/** Found by text, because the page behind an open drawer has no roles. */
export const findLink = (page: Page, id: string) => page.locator('table').getByText(id, { exact: true });

export async function openVolume(page: Page, id: string) {
  await findLink(page, id).click();
  await expect(findDrawer(page).title).toHaveText(id);
}

export async function closeDrawer(page: Page) {
  await page.keyboard.press('Escape');
  await expect(findDrawer(page).root).toHaveCount(0);
}

export async function chooseRange(page: Page, name: string) {
  await findDrawer(page).dropdown.click();
  await page.getByRole('option', { name }).click();
}

export async function expectSummaries(page: Page, summaries: string[]) {
  const { drawnCharts } = findDrawer(page);
  await expect(drawnCharts).toHaveCount(summaries.length);
  for (const [index, summary] of summaries.entries()) {
    await expect(drawnCharts.nth(index)).toHaveAccessibleName(summary);
  }
}

/** Waits until everything about orders-db-data is on screen. */
export async function expectOrdersLoaded(page: Page) {
  await expect(findDrawer(page).value('Utilization')).toHaveText('12%');
  await expectSummaries(page, SUMMARIES_3H);
}

export async function answerNotFound(page: Page, url: RegExp) {
  await page.route(url, (route) =>
    route.fulfill({
      status: 404,
      json: { error: { code: 'volume_not_found', path: [], message: 'No such volume' } },
    }),
  );
}

export function recordRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  return requests;
}

/** `10 Feb 2026` */
export function formatUtcDate(date: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).formatToParts(new Date(date));
  const find = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${find('day')} ${find('month')} ${find('year')}`;
}
