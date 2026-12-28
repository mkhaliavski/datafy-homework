# Fleet charts: implementation

The "Utilization over time" section of the fleet page, between the stat cards and the volumes table.
Behaviour: `fleet-charts.md`.

The title, range dropdown, charts, tooltips and summaries already exist in `UtilizationSection`
(`components/domain`), which the drawer will also use. This feature adds the calculation, the request
and the error boundary, and changes `UtilizationSection` in two places.

Expected:

- One endpoint that returns the fleet's points for a range, with the covered and total volume counts.
- The section on the fleet page, inside one error boundary.
- A section whose height is the same while loading, loaded, empty or failed.

## Files

Server:

- `src/shared/api/fleetUtilization.ts` (new): the answer: the points, which have the shape of
  `UtilizationSample`, the number of volumes covered and the total number of volumes.
- `src/server/fleetUtilization.ts` (new): picks the samples in a range, given the current time, groups
  them by time, and calculates the average, the total and the counts (F3, F4, F6). The drawer's
  endpoint will need the same choice of samples, so keep that a function of its own.
- `src/server/apiRouter.ts` (changed): `GET /fleet/utilization`. Checks the range with `rangeSchema` and
  answers a wrong one with `rejectInput`, as `GET /volumes` does (F11).

Page:

- `src/client/dal/useFleetUtilization.ts` (new): the DAL hook, with the range in its key. Exports the
  start of the key that all ranges share.
- `src/client/components/domain/UtilizationSection.tsx` (changed):
  - Side by side, the error takes exactly the space of both charts (F9). The stacked layout keeps
    today's behaviour; the drawer feature decides on it.
  - It can keep the note's space while the note is not known (F8). A caller without a note, such as the
    drawer, gets no empty space.
- `src/client/features/fleet-charts/FleetCharts.tsx` (new): what the page imports. Holds the
  `ErrorBoundary` with `ErrorTile` as the fallback; its `onReset` removes every range's data.
- `src/client/features/fleet-charts/components/FleetChartsContent.tsx` (new): inside the boundary, so a
  crash resets the range. Holds the range, starting at `DEFAULT_RANGE`, calls the DAL hook, and passes
  `UtilizationSection` the samples, the failure and the note, in the order given in
  `docs/app-patterns.md`.
- `src/client/libs/i18n/en.json` (changed): the note, with its singular form (F6).
- `src/client/pages/fleet/FleetPage.tsx` (changed): renders `FleetCharts` between `StatCards` and
  `VolumesTable`.

## Progress

- [ ] Choosing, averaging and adding up the samples, with the endpoint (F3, F4, F6)
- [ ] The 400 answer for a missing or unknown range (F11)
- [ ] DAL hook
- [ ] `UtilizationSection`: the error's height and the note's space (F8, F9)
- [ ] The section with its range and note (F1, F2, F5-F7, F10)
- [ ] Error boundary, and the feature on the page
