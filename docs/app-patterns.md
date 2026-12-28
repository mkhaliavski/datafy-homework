# App patterns

How every area of the page behaves. An **area** is a part that loads and fails on its own, such as
one stat card, the fleet charts or the table. Specs and tests refer to these rules by number.

## Loading and refreshing

- **G1** IF the analyst asks for different data (opens a volume, changes the filter or a range), THEN
  the affected area shows skeletons until it arrives, and never shows the old data under the new
  selection. Exception: data shown in the last 5 minutes appears at once. IF it was loaded more than a
  minute ago, THEN it is also refreshed as in G2; otherwise no request is sent.
- **G2** IF the same data is refreshed in the background, THEN the current data stays on screen until
  the new data replaces it, and the scroll position does not move. IF the refresh still fails after
  the automatic retries (G4), THEN the old data is replaced by the error of G5.
- **G3** IF the analyst returns to the browser tab, THEN everything on screen refreshes as in G2.

The frame stays and the data changes: titles, table headers, dropdowns and card borders are always on
screen and usable. Only the space inside them switches. Check in this order:

1. The server says the item does not exist: say so, without Retry.
2. The last load failed and nothing is loading now: `ErrorTile` with Retry, even if older data exists.
3. There is data and the last load did not fail: show it.
4. Otherwise: `Skeleton`. This includes loading again after an error. It reserves its space at once
   and fades in after 150 ms.

TanStack Query keeps the old data after a failed refresh and reports the error until a load succeeds,
so check `isError` and `isFetching` before `data`.

Every selection is part of the query key, so different data has a different key. Nothing polls.

## Failures

- **G4** IF a load fails because of the server or network, THEN it is retried automatically up to
  three times after the first attempt. Meanwhile the skeleton stays, or the current data in a
  background refresh. Client errors such as 400 or 404 are not retried.
- **G5** IF a load still fails, THEN that area alone shows an error with a Retry button. Other areas
  keep working. A failed load never replaces the whole page; only a crash can (G12).
- **G6** IF the analyst presses Retry, THEN the skeleton returns and the automatic retries start again
  from zero. There is no limit on manual retries.

The pauses between retries are 1, 2 and 4 seconds, and each attempt gives up after 10 seconds. One
request that feeds two panels gives one error and one Retry.

## Values

- **G7** IF a value is missing, THEN it shows "N/A". A missing Name tag shows "No Name tag" in
  secondary text.
- **G8** Dates are UTC calendar dates without a time, such as "11 Feb 2026". Chart axes show UTC
  times, such as "09:30", with "UTC" stated once per chart.
- **G9** IF the page is reloaded, THEN the drawer is closed, **Compare mode** is off, the filter is All
  Volumes, both ranges are "Last 3 hours", and saved reviews are still there while the server runs.

An empty area shows its message with `EmptyMessage`; charts say "No Results".

## Crashes

- **G10** IF an area crashes while drawing, THEN that area alone shows "Something went wrong" with
  Retry.
- **G11** IF the analyst presses Retry after a crash, THEN that area's cached data is discarded and
  loaded again, starting with the skeleton.
- **G12** IF something crashes outside every area, THEN a full-page message with "Reload page"
  appears.

Every new area gets its own `ErrorBoundary` from `react-error-boundary` around the whole area,
including its title and dropdown, with `ErrorTile` as the fallback. Its `onReset` must remove that
area's queries from the cache; otherwise the same malformed answer crashes it again. After a crash,
the area's filter or range returns to its default.

## Changes

- **G13** IF a change succeeds, THEN its own area updates from the server's response, everything else
  it can affect refetches silently, and data it cannot affect is left alone.

For every mutation:

1. Nothing changes on screen before the server answers, and the browser never works out new values
   itself. The endpoint therefore returns the updated data its own area needs.
2. Cancel running refreshes of that area's data, then put the response into the cache.
3. Invalidate every query the change can affect, including the one just updated, with
   `refetchType: 'all'`. Nothing waits for these.
4. Never retry automatically. A failure shows an error toast with the reason and changes nothing
   else, so what the analyst typed stays.

Toasts are for the result of a mutation, successful or failed. Loading data never shows one: a failed
load has its error tile. Toasts last 5 seconds, or longer while the pointer is over them.
