# Stat cards: implementation

Two cards at the top of the fleet page, above the fleet charts and the volumes table. Each loads,
fails and crashes on its own. Behaviour: `stat-cards.md`.

Expected:

- Two endpoints that count volumes.
- Two cards of equal width, side by side, on the fleet page.
- Each card inside its own error boundary.

## Files

- `src/server/apiRouter.ts` (changed): the two endpoints. The first feature built also removes the
  lint exception on the unused store.
- `src/server/stats.ts` (new): counts all volumes and those that need review.
- `src/shared/api/stats.ts` (new): the answer both endpoints send, an object with one count.
- `src/client/dal/useTotalVolumes.ts`, `src/client/dal/useNeedsReview.ts` (new): one DAL hook per
  request. The review feature will invalidate the second, so its query key must be exported.
- `src/client/features/stat-cards/StatCards.tsx` (new): what the page imports. Lays out the two
  cards.
- `src/client/features/stat-cards/components/TotalVolumesCard.tsx`,
  `src/client/features/stat-cards/components/NeedsReviewCard.tsx` (new): join
  one DAL hook to `StatCard` inside an `ErrorBoundary` whose `onReset` removes that query. The hook is
  called inside the boundary.
- `src/client/features/stat-cards/components/StatCard.tsx` (new): title, description, and the number,
  `Skeleton` or compact `ErrorTile` in one place. Uses `Card`.
- `src/client/pages/fleet/FleetPage.tsx` (changed): renders `StatCards` first.
- `src/client/libs/i18n/en.json` (changed): the texts in S5 and "Couldn't load".

## Progress

- [ ] Counting and both endpoints (S1, S2)
- [ ] DAL hooks
- [ ] `StatCard` with number, skeleton and error (S3, S4, S5)
- [ ] Both cards with their error boundaries, on the page
