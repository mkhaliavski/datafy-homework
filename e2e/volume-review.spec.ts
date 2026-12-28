import type { Page } from '@playwright/test';
import { TEST_NOW, testVolumes } from '../src/server/tests/testVolumes.ts';
import {
  chooseRange,
  closeDrawer,
  detailsOf,
  expectOrdersLoaded,
  findDrawer,
  findLink,
  formatUtcDate,
  LEGACY,
  openVolume,
  ORDERS,
  recordRequests,
} from './drawer.ts';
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

const RETAINED = 'vol-02d8f5b3a1e7c6940';
const SAVE_FAILED = "Couldn't save the review. Try again.";
const REQUIRED = 'Review note is required';
const TOO_LONG = 'Use 500 characters or fewer';

const saveOf = (id: string) => new RegExp(`/api/volumes/${id}/review$`);

const findToast = (page: Page, text: string) =>
  page.locator('[role=region][aria-label=Notifications]').locator('h2').getByText(text, { exact: true });

const findRow = (page: Page, id: string) =>
  page.locator('main tbody tr').filter({ has: page.getByText(id, { exact: true }) });

const getScrollTop = (page: Page) =>
  findDrawer(page).scroller.evaluate((element) => element.scrollTop);

/** Opens the page and a volume that needs a review, and waits until the form is there. */
async function openForm(page: Page, id = ORDERS) {
  await page.goto('/fleet');
  await openVolume(page, id);
  await expect(findDrawer(page).noteInput).toBeVisible();
}

async function saveNote(page: Page, note: string) {
  const { noteInput, saveButton } = findDrawer(page);
  await noteInput.fill(note);
  await saveButton.click();
}

/** Saves a review as somebody else would, without the page knowing. */
async function saveThroughApi(page: Page, reviewNote: string) {
  const answer = await page.request.post(`/api/volumes/${ORDERS}/review`, { data: { reviewNote } });
  expect(answer.status()).toBe(201);
}

/** Counts the skeletons that appear from now on, however briefly. */
async function countNewSkeletons(page: Page) {
  const counter = await page.evaluateHandle(() => {
    const seen = { count: 0 };
    new MutationObserver((mutations) => {
      for (const node of mutations.flatMap(({ addedNodes }) => [...addedNodes])) {
        if (!(node instanceof Element)) continue;
        if (node.matches('.animate-skeleton') || node.querySelector('.animate-skeleton')) {
          seen.count += 1;
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
    return seen;
  });
  return () => counter.evaluate(({ count }) => count);
}

test('A note is saved', async ({ page }) => {
  await openForm(page);
  await expectOrdersLoaded(page);
  const { form, review, value, scroller } = findDrawer(page);
  expect(await getScrollTop(page)).toBe(0);

  await saveNote(page, '  Low usage, ask the payments team  ');

  await expect(review).toBeFocused();
  await expect(review).toBeInViewport({ ratio: 1 });
  expect(await getScrollTop(page)).toBeGreaterThan(0);
  await expect(form).toHaveCount(0);
  await expect(review.locator('p')).toHaveText('Low usage, ask the payments team');
  const today = formatUtcDate(new Date().toISOString());
  await expect(review.locator('td')).toHaveText(['Review', 'Automation', today]);
  await expect(findToast(page, 'Review saved')).toBeVisible();
  await expect(value('Review status')).toHaveText('Reviewed');
  await expect(value('Eligibility')).toHaveText('Supported');
  await expect(value('AutoScale status')).toHaveText('No AutoScaler');
  // The footer is gone with its form: the content reaches the bottom of the window.
  const { y, height } = await getBox(scroller);
  expect(y + height).toBe(900);

  await closeDrawer(page);
  await expect(findRow(page, ORDERS)).toContainText('Reviewed');
  const main = page.locator('main');
  await expect(main.getByText('Needs review', { exact: true }).first().locator('..')).toContainText('9');
  await expect(main.getByText('Total volumes', { exact: true }).locator('..')).toContainText('12');
  await page.getByRole('combobox', { name: 'Volume view' }).click();
  await expect(page.getByRole('option')).toHaveText([
    'All Volumes (12)',
    'Supported (4)',
    'Pending Setup (3)',
    'Unsupported (5)',
  ]);
});

test('A save refetches only what it can affect', async ({ page }) => {
  await page.goto('/fleet');
  await expect(findLink(page, ORDERS)).toBeVisible();
  const view = page.getByRole('combobox', { name: 'Volume view' });
  await view.click();
  await page.getByRole('option', { name: /^Supported/ }).click();
  await expect(page.locator('main tbody tr')).toHaveCount(4);
  await openVolume(page, ORDERS);
  await expectOrdersLoaded(page);

  const getSkeletonCount = await countNewSkeletons(page);
  const requests = recordRequests(page);
  await saveNote(page, 'Checked');
  await expect(findDrawer(page).review).toBeVisible();
  await expect(findRow(page, ORDERS)).toContainText('Reviewed');
  await page.waitForLoadState('networkidle');

  // The note's italic font is loaded when the first one appears, and is not data.
  const paths = requests
    .filter((url) => url.includes('/api/'))
    .map((url) => url.replace(/^.*\/api/, ''))
    .toSorted();
  expect(paths).toEqual([
    '/stats/needs-review',
    '/volumes',
    `/volumes/${ORDERS}`,
    `/volumes/${ORDERS}/review`,
    '/volumes?eligibility=Supported',
  ]);
  expect(await getSkeletonCount()).toBe(0);

  await closeDrawer(page);
  await view.click();
  await page.getByRole('option', { name: /^All Volumes/ }).click();
  await expect(page.locator('main tbody tr')).toHaveCount(12);
  expect(await findRow(page, ORDERS).textContent()).toContain('Reviewed');
});

test('A reviewed volume shows its Review and no form', async ({ page, volumes }) => {
  const reviewedAt = volumes.find(({ id }) => id === RETAINED)?.review.reviewedAt;
  if (!reviewedAt) throw new Error('The sample volume has no review');
  await page.goto('/fleet');
  await openVolume(page, RETAINED);

  const { root, review, charts, form, noteInput, saveButton } = findDrawer(page);
  await expect(review.getByRole('heading')).toHaveText('Review');
  await expect(review.locator('p')).toHaveText('Retained for an audit; revisit next quarter.');
  await expect(review.locator('th')).toHaveText(['Type', 'By', 'Start Time (UTC)']);
  await expect(review.locator('td')).toHaveText(['Review', 'Automation', formatUtcDate(reviewedAt)]);
  expect((await getBox(review)).y).toBeGreaterThan((await getBox(charts)).y);
  for (const part of [form, noteInput, saveButton]) await expect(part).toHaveCount(0);
  await expect(review.getByRole('button')).toHaveCount(0);
  await expect(root.getByRole('button', { name: /edit|remove|delete/i })).toHaveCount(0);
});

test.describe('in Tokyo', () => {
  test.use({
    timezoneId: 'Asia/Tokyo',
    // eslint-disable-next-line no-empty-pattern -- Playwright requires a destructured argument
    volumes: async ({}, use) =>
      use(
        testVolumes(TEST_NOW).map((volume) => ({
          ...volume,
          review: { ...volume.review, reviewedAt: volume.review.reviewedAt && '2026-02-10T22:41:00Z' },
        })),
      ),
  });

  test('Start Time is a UTC calendar date', async ({ page }) => {
    await page.goto('/fleet');
    await openVolume(page, RETAINED);

    await expect(findDrawer(page).review.locator('td').last()).toHaveText('10 Feb 2026');
  });
});

test('Line breaks and long words are kept', async ({ page }) => {
  const word = 'x'.repeat(200);
  await openForm(page);
  await saveNote(page, `First line\n${word}`);

  const { review, scroller } = findDrawer(page);
  const note = review.locator('p');
  // Not toHaveText, which treats a line break as a space.
  await expect.poll(() => note.innerText()).toBe(`First line\n${word}`);
  const lines = await note.evaluate(
    (element) => element.clientHeight / Number.parseFloat(getComputedStyle(element).lineHeight),
  );
  expect(lines).toBeGreaterThan(2);
  for (const element of [note, scroller]) {
    expect(await element.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
  }
});

test('There is no form until the details arrive', async ({ page }) => {
  await page.goto('/fleet');
  const { root, form, noteInput, saveButton, review, value, scroller } = findDrawer(page);
  const releaseOrders = await delayAnswers(page, detailsOf(ORDERS));
  await openVolume(page, ORDERS);
  await expect(value('Region').locator('.animate-skeleton')).toBeVisible();
  for (const part of [form, review]) await expect(part).toHaveCount(0);
  // Not even an empty footer.
  const { y, height } = await getBox(scroller);
  expect(y + height).toBe(900);

  releaseOrders();
  await expect(noteInput).toBeVisible();
  await expect(saveButton).toBeVisible();

  await closeDrawer(page);
  const releaseRetained = await delayAnswers(page, detailsOf(RETAINED));
  // Watches from before the opening, so that even one frame with the form is noticed.
  const forms = await page.evaluateHandle(() => {
    const seen = { count: 0 };
    new MutationObserver(() => {
      if (document.querySelector('[role=dialog] form')) seen.count += 1;
    }).observe(document.body, { childList: true, subtree: true });
    return seen;
  });
  await openVolume(page, RETAINED);
  await expect(value('Region').locator('.animate-skeleton')).toBeVisible();
  releaseRetained();
  await expect(review).toBeVisible();
  await expect(root.locator('form')).toHaveCount(0);
  expect(await forms.evaluate(({ count }) => count)).toBe(0);
});

test('The counter counts what will be saved', async ({ page }) => {
  await openForm(page);
  const { noteInput, counter } = findDrawer(page);
  await expect(counter).toHaveText('0 / 500');

  await noteInput.fill('   Hello 👍   ');
  await expect(counter).toHaveText('7 / 500');

  await noteInput.fill('a'.repeat(501));
  await expect(counter).toHaveText('501 / 500');
  await expect(noteInput).toHaveValue('a'.repeat(501));
});

test('A blank note is not sent', async ({ page }) => {
  await openForm(page);
  const { form, noteInput, saveButton } = findDrawer(page);
  const requests = recordRequests(page);
  const message = form.getByText(REQUIRED);

  await saveButton.click();
  await expect(message).toBeVisible();
  await expect(noteInput).toBeFocused();
  await expect(noteInput).toHaveAttribute('aria-invalid', 'true');
  await expect(noteInput).toHaveAccessibleDescription(new RegExp(REQUIRED));
  const input = await getBox(noteInput);
  const gap = (await getBox(message)).y - (input.y + input.height);
  expect(gap).toBeGreaterThanOrEqual(0);
  expect(gap).toBeLessThan(10);

  await noteInput.pressSequentially('  ');
  await expect(message).toBeVisible();
  await noteInput.pressSequentially('Checked');
  await expect(message).toHaveCount(0);
  await expect(noteInput).toHaveAttribute('aria-invalid', 'false');
  expect(requests.filter((url) => saveOf(ORDERS).test(url))).toEqual([]);
  await expect(page.locator('[role=region][aria-label=Notifications] h2')).toHaveCount(0);
});

test('Leaving the input checks the note', async ({ page }) => {
  await openForm(page);
  await expectOrdersLoaded(page);
  const { form, noteInput } = findDrawer(page);
  await tabTo(page, noteInput);
  await expect(form.getByText(REQUIRED)).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(form.getByText(REQUIRED)).toBeVisible();

  await noteInput.fill('a'.repeat(501));
  await expect(form.getByText(TOO_LONG)).toBeVisible();
  await noteInput.press('End');
  await noteInput.press('Backspace');
  await expect(noteInput).toHaveValue('a'.repeat(500));
  await expect(form.getByText(TOO_LONG)).toHaveCount(0);
  await expect(form.getByText(REQUIRED)).toHaveCount(0);
});

test('Closing discards the note', async ({ page }) => {
  await openForm(page);
  const { form, noteInput, saveButton, counter } = findDrawer(page);
  await noteInput.fill('Draft');
  await closeDrawer(page);

  await openVolume(page, ORDERS);
  await expect(noteInput).toHaveValue('');
  await expect(counter).toHaveText('0 / 500');
  await expect(form.getByText(REQUIRED)).toHaveCount(0);

  await noteInput.focus();
  await saveButton.focus();
  await expect(form.getByText(REQUIRED)).toBeVisible();
  await closeDrawer(page);
  await openVolume(page, LEGACY);
  await expect(noteInput).toHaveValue('');
  await expect(counter).toHaveText('0 / 500');
  await expect(form.getByText(REQUIRED)).toHaveCount(0);
});

test('A save in progress blocks the form and the drawer', async ({ page }) => {
  await openForm(page);
  const { root, noteInput, close, form, review } = findDrawer(page);
  const release = await delayAnswers(page, saveOf(ORDERS));
  const requests = recordRequests(page);
  await noteInput.fill('Checked');
  // Both in one task, before the page can draw the disabled button.
  await findDrawer(page).saveButton.evaluate((button) => {
    if (!(button instanceof HTMLElement)) throw new Error('Not a button');
    button.click();
    button.click();
  });
  const saving = form.getByRole('button', { name: 'Saving…' });
  await expect(saving).toBeDisabled();
  await expect(saving.locator('.animate-spin')).toBeVisible();

  await noteInput.focus();
  await page.keyboard.type('more');
  await expect(noteInput).toHaveValue('Checked');
  await page.keyboard.press('Escape');
  await expect(close).toBeDisabled();
  const x = await getBox(close);
  await page.mouse.click(x.x + x.width / 2, x.y + x.height / 2);
  // Longer than the drawer takes to slide out.
  await page.waitForTimeout(400);
  await expect(root).toBeVisible();
  await expect(noteInput).toHaveValue('Checked');
  expect(requests.filter((url) => saveOf(ORDERS).test(url))).toHaveLength(1);

  release();
  await expect(review.locator('p')).toHaveText('Checked');
  await closeDrawer(page);
});

test('A failed save keeps the note and can be repeated', async ({ page }) => {
  await page.clock.install();
  await openForm(page);
  const attempts = await failAnswers(page, saveOf(ORDERS));
  const { form, noteInput, saveButton, value, review } = findDrawer(page);
  await saveNote(page, 'Checked');

  const toast = findToast(page, SAVE_FAILED);
  await expect(toast).toBeVisible();
  await expect(form.locator('p')).toHaveCount(0);
  await expect(noteInput).toHaveValue('Checked');
  await expect(saveButton).toBeEnabled();
  await expect(value('Review status')).toHaveText('Needs review');

  await page.clock.runFor(10_000);
  await expect(toast).toHaveCount(0);
  expect(attempts.count).toBe(1);

  await page.unroute(saveOf(ORDERS));
  await saveButton.click();
  await expect(review.locator('p')).toHaveText('Checked');
});

test('A save without an answer fails after 10 seconds', async ({ page }) => {
  await page.clock.install();
  await openForm(page);
  await delayAnswers(page, saveOf(ORDERS));
  const { form, noteInput } = findDrawer(page);
  await page.clock.pauseAt(Date.now() + 60_000);
  await saveNote(page, 'Checked');
  await page.clock.runFor(9_900);
  await expect(form.getByRole('button', { name: 'Saving…' })).toBeVisible();
  await expect(findToast(page, SAVE_FAILED)).toHaveCount(0);

  await page.clock.runFor(200);
  await expect(findToast(page, SAVE_FAILED)).toBeVisible();
  await expect(noteInput).toHaveValue('Checked');
  await page.clock.resume();
  await closeDrawer(page);
});

test('Someone else was faster', async ({ page }) => {
  await openForm(page);
  const { root, form, noteInput, saveButton, review } = findDrawer(page);
  await noteInput.fill('Mine');
  await saveThroughApi(page, 'Theirs');
  await saveButton.click();
  await expect(findToast(page, 'This volume has already been reviewed')).toBeVisible();
  await expect(noteInput).toHaveValue('Mine');

  await leaveTab(page);
  await returnToTab(page);
  await expect(review.locator('p')).toHaveText('Theirs');
  await expect(form).toHaveCount(0);
  await expect(root).not.toContainText('Mine');
});

test('The volume disappeared before the save', async ({ page }) => {
  await openForm(page);
  await page.route(saveOf(ORDERS), (route) =>
    route.fulfill({
      status: 404,
      json: { error: { code: 'volume_not_found', path: [], message: 'No such volume' } },
    }),
  );
  await saveNote(page, 'Checked');

  await expect(findToast(page, 'Volume not found')).toBeVisible();
  await expect(findDrawer(page).noteInput).toHaveValue('Checked');
});

test('A refresh finds a Review while a note is being typed', async ({ page }) => {
  await openForm(page);
  await expectOrdersLoaded(page);
  const { root, form, noteInput, scroller, review } = findDrawer(page);
  await scroller.evaluate((element) => {
    element.scrollTo(0, (element.scrollHeight - element.clientHeight) / 2);
  });
  await noteInput.fill('Mine');
  await expect(noteInput).toBeFocused();
  const scrollTop = await getScrollTop(page);
  expect(scrollTop).toBeGreaterThan(0);

  await leaveTab(page);
  await saveThroughApi(page, 'Theirs');
  const getSkeletonCount = await countNewSkeletons(page);
  await returnToTab(page);

  await expect(review.locator('p')).toHaveText('Theirs');
  await expect(form).toHaveCount(0);
  await expect(root).toBeFocused();
  expect(await getScrollTop(page)).toBe(scrollTop);
  expect(await getSkeletonCount()).toBe(0);
  await expect(page.locator('[role=region][aria-label=Notifications] h2')).toHaveCount(0);
});

test('A silent refresh leaves a typed note alone', async ({ page }) => {
  await openForm(page);
  await expectOrdersLoaded(page);
  const { noteInput } = findDrawer(page);
  await noteInput.fill('Draft');
  await leaveTab(page);
  const release = await delayAnswers(page, detailsOf(ORDERS));
  const refresh = page.waitForRequest(detailsOf(ORDERS));
  const answer = page.waitForResponse(detailsOf(ORDERS));
  await returnToTab(page);
  await refresh;
  await expect(noteInput).toHaveValue('Draft');

  release();
  await (await answer).finished();
  await page.waitForLoadState('networkidle');
  await expect(noteInput).toHaveValue('Draft');
  await expect(noteInput).toBeFocused();
});

test('A typed note survives a failed refresh', async ({ page }) => {
  await page.clock.install();
  await openForm(page);
  const { form, noteInput, counter, alert, retry } = findDrawer(page);
  await noteInput.fill('Draft');
  await leaveTab(page);
  await failAnswers(page, detailsOf(ORDERS));
  await returnToTab(page);
  await skipRetriesUntilVisible(page, alert);
  await expect(alert).toHaveText("Couldn't load volume detailsRetry");
  await expect(form).toHaveCount(0);

  await page.unroute(detailsOf(ORDERS));
  await retry.click();
  await expect(noteInput).toHaveValue('Draft');
  await expect(counter).toHaveText('5 / 500');
});

for (const { name, malformed } of [
  { name: 'A typed note survives a crash', malformed: () => null },
  // Only the content crashes here: the form could still be drawn, but must not be.
  {
    name: 'A typed note survives a crash in the tags',
    malformed: (answer: object) => ({ ...answer, tags: null }),
  },
]) {
  test(name, async ({ page }) => {
    await openForm(page);
    const { form, noteInput, scroller, retry, value } = findDrawer(page);
    await noteInput.fill('Draft');
    await leaveTab(page);
    const answer = await (await page.request.get(`/api/volumes/${ORDERS}`)).json();
    await page.route(detailsOf(ORDERS), (route) => route.fulfill({ json: malformed(answer) }));
    await returnToTab(page);
    await expect(scroller).toHaveText('Something went wrongRetry');
    await expect(form).toHaveCount(0);

    await page.unroute(detailsOf(ORDERS));
    await retry.click();
    await expect(noteInput).toHaveValue('Draft');
    await expect(value('Utilization')).toHaveText('12%');
  });
}

test('A crash hides the form only until the next opening', async ({ page }) => {
  await page.route(detailsOf(ORDERS), (route) => route.fulfill({ json: null }));
  await page.goto('/fleet');
  await openVolume(page, ORDERS);
  const { scroller, noteInput } = findDrawer(page);
  await expect(scroller).toHaveText('Something went wrongRetry');

  await closeDrawer(page);
  await openVolume(page, LEGACY);
  await expect(noteInput).toBeVisible();
});

test('A saved Review survives a reload, a typed note does not', async ({ page }) => {
  await openForm(page);
  const { noteInput, review } = findDrawer(page);
  await saveNote(page, 'Checked');
  await expect(review).toBeVisible();
  await closeDrawer(page);
  await openVolume(page, LEGACY);
  await noteInput.fill('Draft');

  await page.reload();
  await openVolume(page, ORDERS);
  await expect(review.locator('p')).toHaveText('Checked');
  await closeDrawer(page);
  await openVolume(page, LEGACY);
  await expect(noteInput).toHaveValue('');
});

test('Toasts work beside the open drawer', async ({ page }) => {
  await openForm(page);
  await failAnswers(page, saveOf(ORDERS));
  const { root, noteInput } = findDrawer(page);
  await expect.poll(async () => (await getBox(root)).x).toBe(1012);
  // Screen readers announce what appears in an alert.
  const announcement = page.getByRole('alert').filter({ hasText: SAVE_FAILED });
  await expect(announcement).toHaveCount(0);
  await saveNote(page, 'Checked');
  await expect(announcement).not.toHaveCount(0);

  const title = findToast(page, SAVE_FAILED);
  const box = await getBox(title);
  expect(box.x + box.width).toBeLessThan(1012);
  const isOnTop = await title.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return document.elementFromPoint(x + width / 2, y + height / 2) === element;
  });
  expect(isOnTop).toBe(true);

  // Not by role: Base UI hides the X from screen readers until the notifications have the focus.
  await page.locator('[role=region][aria-label=Notifications] button[aria-label=Close]').click();
  await expect(title).toHaveCount(0);
  await page.waitForTimeout(400);
  await expect(noteInput).toHaveValue('Checked');
});

test("The form has the design's sizes", async ({ page }) => {
  await openForm(page);
  await expectOrdersLoaded(page);
  const { root, form, noteInput, saveButton, scroller, findCard } = findDrawer(page);
  await expect.poll(async () => (await getBox(root)).x).toBe(1012);
  const empty = await getBox(noteInput);
  await noteInput.fill(Array.from({ length: 10 }, (_, index) => `Line ${index}`).join('\n'));

  expect(await getBox(noteInput)).toEqual(empty);
  const { lines, scrolls } = await noteInput.evaluate((element) => {
    const { lineHeight, paddingTop, paddingBottom } = getComputedStyle(element);
    const padding = Number.parseFloat(paddingTop) + Number.parseFloat(paddingBottom);
    return {
      lines: (element.clientHeight - padding) / Number.parseFloat(lineHeight),
      scrolls: element.scrollHeight > element.clientHeight,
    };
  });
  expect(lines).toBeCloseTo(3, 0);
  expect(scrolls).toBe(true);
  expect((await getBox(saveButton)).height).toBeGreaterThanOrEqual(44);

  const fixed = await getBox(form);
  await chooseRange(page, 'Last 24 hours');
  await expect(page.locator('[role=dialog]').getByLabel(/last 24 hours/)).toHaveCount(2);
  await scroller.evaluate((element) => element.scrollTo(0, element.scrollHeight));
  expect(await getBox(form)).toEqual(fixed);
  const chart = await getBox(findCard('Usage (GiB)'));
  expect(chart.y + chart.height).toBeLessThan(fixed.y);
});
