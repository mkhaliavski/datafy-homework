# Volumes table: implementation

The list of volumes at the bottom of the fleet page, below the stat cards and the fleet charts.
Behaviour: `volumes-table.md`.

The first step is a change to the foundation. `src/shared/models/volume.ts` holds the server's complete
`Volume`, although only what crosses the API belongs in `shared`. The complete model moves to the
server and is built from the shared parts, so each field is still defined once.

Expected:

- `Volume`, with its samples, exists only on the server.
- One endpoint that filters, counts and returns table rows.
- A `Table` in `components/base` that the feature only fills with data.
- The whole feature on the fleet page, inside one error boundary.
- The volume to open is reported to the page. The page ignores it until the drawer feature exists.

## Files

Moving the model:

- `src/shared/models/volume.ts` (changed): **Eligibility**, the utilization sample, and the volume's
  details, which are every field except the samples.
- `src/server/models/volume.ts` (new): the complete `Volume`: the shared details plus the samples.
- `src/server/volumesFile.ts`, `volumeStore.ts`, `createApp.ts`, `shiftDates.ts`, `testVolumes.ts` and
  `e2e/fixtures.ts` (changed): import `Volume` from its new place.
- `docs/code-standards.md` (changed): add `server/models/` to the folder tree. Replace the rule that
  answers are derived from the server's model: `shared` holds only what crosses the API, smaller
  answers are derived from the shared details with `Pick` or `Omit`, and the server's model extends
  them.

Server:

- `src/shared/api/volumesTable.ts` (new): the row type, `VolumeTableRow`, picked from the details with
  the review reduced to `reviewed`; the filter's Zod schema; and the answer described in T6.
- `src/server/volumesTable.ts` (new): filters, counts and turns volumes into rows.
- `src/server/errors.ts` (changed): turns a failed Zod check into the 400 answer, with the issue's own
  code and path. Later endpoints reuse it.
- `src/server/apiRouter.ts` (changed): `GET /volumes`. The first feature built also removes the lint
  exception on the unused store.

The base table:

- `src/client/components/base/Table.tsx` (new): a namespace that draws any table and knows nothing about
  volumes. Its parts are `Table.Root`, `Table.Header`, `Table.HeaderCell`, `Table.Body`, `Table.Row`,
  `Table.Cell`, `Table.Message` (one cell across all columns, for an error or empty text) and
  `Table.Footer`. It renders real table elements and owns the look, the scrolling in both directions,
  the header that stays in place, the option to keep a column in place, and a footer that stays below
  the scrolling rows. It fills the height it is given. The caller passes the column widths and the
  minimum width. If it passes 150 lines, split it into files in `components/base/table/`.
- `docs/code-standards.md` (changed): add `Table` to the list of components to use. Say that a generic
  building block, such as a table or a drawer, goes in `components/base` from its first use.

Page:

- `src/client/dal/useVolumesTable.ts` (new): the DAL hook, with the filter in its key. The review
  feature will invalidate every filter's data at once, so the shared start of the key must be exported.
- `src/client/features/volumes-table/VolumesTable.tsx` (new): what the page imports. Holds the
  `ErrorBoundary`, whose `onReset` removes every filter's data.
- `src/client/features/volumes-table/components/VolumesTableContent.tsx` (new): inside the boundary.
  Holds the filter, calls the DAL hook, and composes the tab, the toolbar and the `Table` with its
  column titles, result line and footer text. Sets the table's height (T13, T14).
- `src/client/features/volumes-table/components/VolumesToolbar.tsx` (new): the Volume view `Select`
  with its counts, and the decorative Filters button.
- `src/client/features/volumes-table/components/VolumesTableRows.tsx` (new): what the table's body
  holds: volumes, skeleton rows, `ErrorTile` or `EmptyMessage`, in the order given in
  `docs/app-patterns.md`.
- `src/client/features/volumes-table/components/VolumeRow.tsx` (new): fills the cells of one row. Uses
  `Button` as a link, `Badge`, `ValueWithUnit`, `EligibilityBadge`, `AutoscaleStatus` and
  `ReviewStatus`.
- `src/client/features/volumes-table/consts.ts` (new): column widths, as shares of the table: Volume
  24%, Instance ID 15%, Current Size 11%, Utilization 10%, Eligibility 13%, AutoScale status 15%,
  Review status 12%. The table's minimum width is 880 px, its minimum height 320 px, and a row's 58 px.
- `src/client/components/domain/AutoscaleStatus.tsx` (changed): the tooltip repeats the status, for
  unknown ones too (T12).
- `src/client/libs/i18n/en.json` (changed): this feature's texts. Remove
  `autoscaleStatus.explanation`.
- `src/client/pages/fleet/FleetPage.tsx` (changed): renders `VolumesTable` last.

## Progress

- [ ] Move the complete `Volume` to the server and update `docs/code-standards.md`
- [ ] Filtering, counting and rows, with the endpoint (T2, T6)
- [ ] The 400 answer for an unknown eligibility (T19)
- [ ] DAL hook
- [ ] The base `Table`: look, scrolling, fixed header and column, footer
- [ ] Tab and toolbar (T1, T18)
- [ ] The volumes table's columns and height (T9, T13-T16)
- [ ] Rows, with the new tooltip text (T7, T10-T12)
- [ ] Loading, failed and empty states (T4, T5, T8)
- [ ] Result line and footer text (T3, T17)
- [ ] Error boundary, and the feature on the page
