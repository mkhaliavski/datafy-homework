import { expect, test } from './fixtures.ts';
import { skipRetriesUntilVisible } from './helpers.ts';

test('every page address leads to the fleet page', async ({ page }) => {
  await page.goto('/somewhere/else');

  await expect(page).toHaveURL('/fleet');
  await expect(page.getByRole('heading', { name: 'Fleet Manager' })).toBeVisible();
});

test('the page fits an 800 px wide and 300 px high window', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 300 });
  await page.goto('/fleet');
  await expect(page.getByRole('heading', { name: 'Fleet Manager' })).toBeVisible();

  const overflow = await page.evaluate(() => {
    const { scrollWidth, clientWidth, scrollHeight, clientHeight } = document.documentElement;
    return { sideways: scrollWidth - clientWidth, down: scrollHeight - clientHeight };
  });
  expect(overflow).toEqual({ sideways: 0, down: 0 });
  await page.getByRole('button', { name: 'Help' }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Help' })).toBeInViewport({ ratio: 1 });
});

test('an unknown API address is a 404, not the page', async ({ request }) => {
  const response = await request.get('/api/nothing-here');

  expect(response.status()).toBe(404);
  expect(await response.json()).toMatchObject({ error: { code: 'endpoint_not_found' } });
});

test.describe('with a data file that cannot be used', () => {
  test.use({ isDataUsable: false });

  test('every area shows its own error with Retry', async ({ page }) => {
    await page.clock.install();
    await page.goto('/fleet');
    await skipRetriesUntilVisible(page, page.getByText("Couldn't load volumes"));

    await expect(page.getByText("Couldn't load", { exact: true })).toHaveCount(2);
    await expect(page.getByText("Couldn't load utilization")).toBeVisible();
    await expect(page.getByRole('button', { name: 'Retry' })).toHaveCount(4);
    await expect(page.getByRole('heading', { name: 'Fleet Manager' })).toBeVisible();
  });
});
