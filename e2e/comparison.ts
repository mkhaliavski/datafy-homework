import { expect, type Page } from '@playwright/test';

export const TRAINING = 'vol-03f9d2a6c81b47e05';
export const REDIS = 'vol-07d5a3e90b6c1f482';
export const UNNAMED = 'vol-0c47e8b15a2d9f630';

export const DIFFERENCE_COLOR = 'rgb(232, 238, 254)';

export function findCompare(page: Page) {
  const table = page.locator('table');
  const checkbox = (id: string) => table.getByRole('checkbox', { name: `Select ${id}` });
  return {
    start: page.getByRole('button', { name: 'Compare volumes' }),
    cancel: page.getByRole('button', { name: 'Cancel' }),
    submit: page.getByRole('button', { name: 'Compare', exact: true }),
    count: page.getByText(/^\d of 2 selected$/),
    filters: page.getByRole('button', { name: 'Filters' }),
    /** The table's section, which takes the focus when a control cannot. */
    section: page.getByRole('region', { name: 'Volume Review' }),
    checkboxes: table.getByRole('checkbox'),
    ticked: table.getByRole('checkbox', { checked: true }),
    checkbox,
    /** A part of the row that is no control. */
    size: (id: string) =>
      table.locator('tr', { has: page.locator(`[data-volume-id="${id}"]`) }).getByText('GiB'),
  };
}

export function findComparison(page: Page) {
  const root = page.getByRole('dialog', { name: 'Compare volumes' });
  const rows = root.getByRole('row').filter({ has: page.getByRole('rowheader') });
  const row = (label: string) =>
    root.getByRole('row').filter({ has: page.getByRole('rowheader', { name: label }) });
  return {
    root,
    title: root.getByRole('heading', { name: 'Compare volumes' }),
    close: root.getByRole('button', { name: 'Close' }),
    /** The element that scrolls the rows. */
    scroller: root.locator('.overflow-y-auto'),
    /** The shadow at the bottom edge. */
    scrollShadow: root.locator('.bg-linear-to-t'),
    left: root.getByRole('columnheader').nth(0),
    right: root.getByRole('columnheader').nth(1),
    rows,
    row,
    values: (label: string) => row(label).getByRole('cell'),
    different: root.getByRole('rowheader', { name: /Different$/ }),
    note: root.getByText('Highlighted rows differ'),
    skeletons: root.locator('.animate-skeleton'),
    crash: root.getByText('Something went wrong'),
  };
}

export async function tickPair(page: Page, first: string, second: string) {
  const { start, checkbox } = findCompare(page);
  await start.click();
  await checkbox(first).click();
  await checkbox(second).click();
}

/** Needs the fleet page, outside compare mode. */
export async function comparePair(page: Page, first: string, second: string) {
  await tickPair(page, first, second);
  await findCompare(page).submit.click();
  await expect(findComparison(page).title).toBeVisible();
}

export async function closeComparison(page: Page) {
  await page.keyboard.press('Escape');
  await expect(findComparison(page).root).toHaveCount(0);
}
