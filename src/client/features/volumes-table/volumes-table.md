# Volumes table

The main list on the fleet page. A storage analyst narrows the account's volumes by **Eligibility**,
compares them in a table and picks one to inspect, or two for a **Comparison**. The feature covers the
"Volume Review" tab, the Volume view dropdown, the Filters button, the table, the result line, the footer
and **Compare mode**. It uses `GET /api/volumes?eligibility=`.

## Requirements

- **T1** The Volume view dropdown offers All Volumes (default), Supported, Pending Setup and
  Unsupported, each with its count, such as "Supported (4)". Initially 12, 4, 3 and 5. While the
  counts are not known, the labels stand without numbers and the dropdown stays usable.
- **T2** IF a filter is chosen, THEN only matching volumes are shown, in their original order.
- **T3** The result line follows the filter: "1 - 12 out of 12 volumes", or "1 - 4 out of 4 volumes"
  for Supported. One result reads "1 - 1 out of 1 volume".
- **T4** IF the account has volumes but none match the filter, THEN the table shows "No volumes match
  this view" and the line reads "0 volumes".
- **T5** IF the account has no volumes, THEN the table shows "No volumes in this account", whatever
  the filter, and the line reads "0 volumes".
- **T6** The server filters and counts. Its answer carries only the matching rows and the totals: all
  volumes, then each **Eligibility**, whatever the filter. The page reads every number from the totals
  and calculates none.
- **T7** IF a Name tag or an **AutoScale status** is long, THEN it wraps in full and the row grows. Every
  other value stays on one line and is shown whole.
- **T8** IF the table is loading or has failed, THEN the result line is hidden.
- **T9** The columns are Volume, Instance ID, Current Size, Utilization, Eligibility, AutoScale status
  and Review status. In **Compare mode** a column of checkboxes stands before them.
- **T10** The Volume column shows the Volume ID as a link, with the Name tag beneath it.
- **T11** IF the analyst activates a Volume ID, by mouse or keyboard, THEN that volume is the one to
  open. What opens is outside this feature.
- **T12** Each **AutoScale status** has an info icon before it. IF the analyst points at the icon or
  presses it, THEN a tooltip repeats the status, such as "Boot Volume".
- **T13** A list of more than six rows takes at most the height the window has left below everything
  else. IF its rows need more, THEN they scroll inside the table, under a header that stays in place. IF
  less than 450 px is left, THEN the table may still take 450 px, about six rows, and the page scrolls.
- **T14** IF the rows need less than the height that is left, THEN the table is only as tall as its rows,
  and the result line and footer follow directly below them. A list of up to six rows, an empty table
  and a failed one are always shown whole, and the page keeps no empty space for more rows. What is
  above the table never moves, unless the page was scrolled further than its new height allows.
- **T15** The table takes the full width of the page. Its columns take 24, 15, 11, 10, 13, 15 and 12% of
  it, in the order of T9, but each is at least as wide as its content.
  IF the window is too narrow for that, THEN the columns scroll sideways inside the table while the
  Volume column stays in place. The page itself does not scroll sideways. In **Compare mode** the
  checkbox column is about 44 px wide and stays in place too, and the other seven columns share the rest
  of the width in the same proportions.
- **T16** IF the filter changes, THEN the table starts at its first row.
- **T17** The footer reads "Reviews don't change a volume's eligibility or AutoScale status, and
  change nothing in AWS."
- **T18** The "Volume Review" tab and the Filters button are decorative: the keyboard reaches them and
  they do nothing.
- **T19** IF a request asks for an eligibility that does not exist, THEN the server rejects it.
- **T20** IF the table is loading, THEN it shows five skeleton rows, and the page keeps the height that a
  long list needs until the answer arrives.

Compare mode:

- **T21** A "Compare volumes" button stands to the left of Filters. IF it is pressed, THEN **Compare
  mode** starts with nothing ticked, and the filter stays. IF the table is loading or has failed, or the
  account has fewer than two volumes, THEN the button is disabled.
- **T22** In **Compare mode** the button is replaced by a count, such as "1 of 2 selected", and the buttons
  "Cancel" and "Compare". "Compare" is disabled until two volumes are ticked. Filters stays.
- **T23** IF the analyst clicks a row or its checkbox, or presses Space on the checkbox, THEN the volume is
  ticked, or unticked if it was ticked. The Volume ID still opens its volume (T11) and the info icon still
  shows its tooltip (T12); neither changes a tick.
- **T24** IF two volumes are ticked, THEN every other checkbox is disabled, and clicking those rows does
  nothing, until one is unticked.
- **T25** Ticks stay when the filter changes, even if it hides the volume, when the table refreshes or
  fails to load, and when a volume is opened and closed. The count includes hidden volumes.
- **T26** IF "Compare" is pressed, THEN the two volumes are the ones to compare, in the order in which they
  were ticked. What opens is outside this feature.
- **T27** **Compare mode** ends, and every tick is cleared, when "Cancel" is pressed, when the
  **Comparison** closes, and when the table is reset after a crash (G11). Escape does not end it.
- **T28** IF **Compare mode** starts, THEN "Cancel" has the keyboard focus. IF it ends by "Cancel" or by
  closing the **Comparison**, THEN "Compare volumes" has it, or the table if that button is disabled.
- **T29** A ticked checkbox is navy with a white check mark. The rest of its row looks as before.

## Decisions

- **All matching rows are shown, without pages.** Pagination is out of scope. The result line keeps
  the wording of a paged list, always from 1 to the filtered total, so pages can be added later.
- **The table keeps room for about six rows, even if the page must scroll.** With the cards and charts
  above it, a 900 px window has room for only three rows, too few to compare volumes. The cost: in such a
  window there are two scrolling areas, the page and the table. Rejected: squeezing the table so that
  the page never scrolls.
- **More rows scroll inside the table.** The header and the result line stay with the rows, however many
  volumes there are. Rejected: a table as long as its rows, where the header scrolls away and the result
  line, the footer and the sideways scrollbar are below the last row.
- **A short list makes a short table.** Rejected: the same height for every filter, which leaves white
  space between a few rows and the result line. The cost: the result line and the footer move when the
  filter changes.
- **Only a long list reserves 450 px.** Reserving it for every table made the page scroll over empty
  space below a few rows or "No volumes in this account". The cost: in a low window the page gets
  shorter when such an answer arrives, and scrolls up if it was at its end.
- **Loading keeps the height of a long list.** Otherwise a page scrolled down to the table would jump on
  every change of the filter.
- **The totals hold every count once.** The account total is the one for all volumes, and the filtered
  total is the one for the selected view. Rejected: separate fields for these two, which repeated the
  same numbers; and leaving out the total for all volumes, which the page would then have to add up.
- **The Volume column stays in place.** Otherwise "36%" would stand there without its volume.
- **The tooltip repeats the status instead of explaining it.** We have no confirmed meaning for these
  statuses. An explanation could be wrong, or read as the reason for the **Eligibility**, which is
  independent.
- **"Volume view" is not shown on screen.** It names the dropdown for screen readers. The selected
  option speaks for itself.
- **The columns have the design's shares.** They also stay in place when rows replace the skeletons and
  when the filter changes. The cost: "Unsupported Volume Size" needs two lines at 1440 px. In a window
  too narrow for the shares, content decides the widths, so nothing is cut off. Rejected: widths taken
  from the content alone, which differed from the design.
- **Only the Name tag and the AutoScale status wrap.** The first can be a whole sentence, and the second
  has several words. The other values are short, and an ID or a tag broken over several lines looks
  wrong.
- **A row carries only what the columns show.** Of the **Review** it says only whether there is one.

- **Checkboxes appear only in Compare mode.** The normal table keeps exactly the design's seven columns.
  Rejected: checkboxes that are always there, which change the design's table for a task done now and
  then; and choosing the second volume from the drawer, which blocks the table.
- **A third volume cannot be ticked.** Rejected: letting it replace the first one, because a tick would
  disappear without the analyst asking for it.
- **Ticks survive the filter.** So a Supported volume can be compared with an Unsupported one. The cost: a
  hidden volume can be unticked only after changing the filter back. The count keeps it from being
  forgotten, and "Cancel" clears everything.
- **Closing the Comparison ends Compare mode.** The table is back to normal without another step. The cost:
  comparing the next pair starts from nothing.
- **Only the checkbox shows the selected state.** The design's selected state is navy with white text. On a
  whole row it would need new colours for the links, badges and Review status.
- **The checkbox and the Volume column both stay in place.** Otherwise a tick would stand beside "36%"
  without its volume.

## Scenarios

### The table lists every volume (T1, T3, T9, T10, T17)

1. Open the page with the sample data.

Expected: 12 rows. The dropdown reads "All Volumes (12)" and the line "1 - 12 out of 12 volumes". The
first row reads vol-0a1b2c3d4e5f60718, orders-db-data, i-0b7e1c9a2d4f58601, 1,000 GiB, 12%, Supported,
No AutoScaler, Needs review. The footer text is below the table.

Checked by: automated

### Choosing a filter changes the rows and the result line (T1, T2, T3)

1. Open the page and open the dropdown.
2. Choose Pending Setup.

Expected: the options read "All Volumes (12)", "Supported (4)", "Pending Setup (3)" and "Unsupported
(5)". Then three rows, in this order: logs-archive, the Finance volume, build-cache-eu. The line reads
"1 - 3 out of 3 volumes".

Checked by: automated

### The server filters, counts and keeps the order (T2, T6)

1. Request `/api/volumes`, then the same with each eligibility.

Expected: 12, 4, 3 and 5 rows in file order. Besides its rows, every answer has only the
totals: 12, 4, 3 and 5.

Checked by: automated

### A row carries only what the table shows (T6)

1. Request `/api/volumes`.

Expected: no row has samples, tags, eligibility notes, or a review's note, author or date.

Checked by: automated

### The server rejects an unknown eligibility (T19)

1. Request `/api/volumes?eligibility=Broken`, then `/api/volumes?eligibility=`.

Expected: both answer 400 with the code `invalid_value` and the path `["eligibility"]`.

Checked by: automated

### No volume matches the filter (T4)

1. Open the page with the sample data without its five Unsupported volumes.
2. Choose Unsupported.

Expected: "No volumes match this view" under the table header, "0 volumes" and "Unsupported (0)".

Checked by: automated

### The account has no volumes (T5)

1. Open the page with no volumes.
2. Choose Supported.

Expected: before and after choosing, "No volumes in this account" under the table header and "0
volumes".

Checked by: automated

### An empty table does not make the page scroll (T14)

1. Open the page with no volumes in a 1440 x 900 window.

Expected: the whole page is visible, down to the footer text, and has nothing to scroll.

Checked by: automated

### A single result is written in the singular (T3)

1. Open the page with one volume.

Expected: "1 - 1 out of 1 volume".

Checked by: automated

### Long and missing values are readable (T7, G7)

1. Open the page.
2. Look at the Finance volume, vol-0c47e8b15a2d9f630 and dev-sandbox-02.

Expected: the Finance volume's whole name is visible on several lines. vol-0c47e8b15a2d9f630 shows "No
Name tag" and Utilization "N/A". dev-sandbox-02 shows Instance ID "N/A", without the blue chip.

Checked by: automated

### The columns have the design's widths (T15)

1. Open the page in a 1440 x 900 window.
2. Choose Unsupported.

Expected: both times the columns take 24, 15, 11, 10, 13, 15 and 12% of the table's width.

Checked by: automated

### Only the Name tag and the AutoScale status wrap (T7, T15)

1. Open the page in an 800 x 900 window.

Expected: in every row, every value except the Name tag and the AutoScale status is on one line and
shown whole. No AutoScale status is cut off or broken inside a word.

Checked by: automated

### A Volume ID can be reached and named by keyboard (T10, T11)

1. Open the page.
2. Press Tab until vol-0a1b2c3d4e5f60718 has focus.

Expected: it is a button named "vol-0a1b2c3d4e5f60718" with a visible focus outline.

Checked by: automated

### The info icon repeats the status (T12)

1. Open the page and point at the info icon of legacy-app-root.
2. Move away, reach the same icon with Tab and press Enter.

Expected: both times a tooltip reads "Boot Volume".

Checked by: automated

### An unknown AutoScale status is shown as it arrives (T12)

1. Open the page with a volume whose AutoScale status is "Something New".

Expected: the row shows "Something New", and its info icon's tooltip reads the same.

Checked by: automated

### A long list fills the rest of the window and keeps its header (T13)

1. Open the page in a 1440 x 1200 window.
2. Scroll the table to its last row.

Expected: after step 1 the page has nothing to scroll. The dropdown, the header, at least one whole
row, the result line and the footer are visible together, and the table ends at the bottom of the
page. After step 2 jenkins-agent-root is visible and the header has not moved.

Checked by: automated

### A short window scrolls the page instead of squeezing the table (T13)

1. Open the page in a 1440 x 900 window.
2. Scroll the page to its end.

Expected: the table is 450 px tall. After step 2 the header, the first five rows whole, the
result line and the footer are visible together.

Checked by: automated

### A short list makes a short table (T14, T16)

1. Open the page in a 1440 x 1080 window.
2. Scroll the table to its last row.
3. Choose Pending Setup.
4. Choose All Volumes.

Expected: after step 3 the table is as tall as its three rows, with the result line directly below the
last one. After step 4 the table is as tall as in step 1. The dropdown never moves, and after steps 3
and 4 the table starts at its first row.

Checked by: automated

### A short list leaves no empty space below it (T14)

1. Open the page in a 1440 x 600 window.
2. Choose Pending Setup.
3. Scroll the page to its end.

Expected: all three rows are shown without scrolling inside the table, and only the page's padding is
below the footer.

Checked by: automated

### A narrow window keeps the Volume column in place (T15)

1. Open the page in an 800 x 900 window.
2. Scroll the table sideways to its end.

Expected: Review status is visible, the Volume IDs are still on the left, and the page has not
scrolled sideways.

Checked by: automated

### The layout holds at every supported width (T7, T13, T15)

1. Open the page at 800, 1024 and 1440 px wide.

Expected: no text overlaps or is cut off. At 1440 px all seven columns fit without scrolling.

Checked by: agent

### Decorative controls do nothing (T18)

1. Open the page and reach the "Volume Review" tab and the Filters button with Tab.
2. Press Enter on each.

Expected: both can be focused. No request is sent and nothing on the page changes.

Checked by: automated

### A new filter never shows the old rows (G1, T1, T8, T20)

1. Open the page and wait for its rows.
2. Delay the answer for Supported and choose Supported.

Expected: five skeleton rows under the header, no old rows, no result line, and the dropdown reads
"Supported" without a number. Then 4 rows and "Supported (4)".

Checked by: automated

### A filter visited before appears at once (G1)

1. Open the page, choose Supported and wait for its rows.
2. Choose All Volumes within a minute.
3. Choose Supported, wait more than a minute, delay all further answers and choose All Volumes.

Expected: after steps 2 and 3, 12 rows at once, without a skeleton. Step 2 sends no request; step 3
sends one.

Checked by: automated

### Returning to the tab refreshes the table silently (G2, G3)

1. Open the page and scroll the table to its last row.
2. Leave the browser tab. Make the next answer show jenkins-agent-root as reviewed, and delay it.
3. Return to the tab.

Expected: the rows stay until the answer arrives. Then jenkins-agent-root reads "Reviewed", and the
table has not scrolled.

Checked by: automated

### The table fails to load and recovers (G4, G5, G6, T8)

1. Make `/api/volumes` answer 500.
2. Open the page and wait for the three automatic retries, about 7 seconds.
3. Let the request succeed and press Retry.

Expected: during the retries, skeleton rows. After them, "Couldn't load volumes" and Retry under the
table header, no result line, and a usable dropdown without numbers. The rest of the page works. After
Retry, skeleton rows and then 12 rows.

Checked by: automated

### A failed refresh replaces the rows with the error (G2, G5)

1. Open the page and wait for its rows.
2. Leave the browser tab, make `/api/volumes` answer 500, and return.
3. Wait for the three automatic retries.

Expected: the rows stay during the retries. Then "Couldn't load volumes" and Retry replace them.

Checked by: automated

### Reloading the page returns to All Volumes (G9)

1. Open the page, choose Supported and reload.

Expected: the dropdown reads "All Volumes (12)" and there are 12 rows.

Checked by: automated

### A crash stays inside the table (G10, G11)

1. Open the page. Make the answer for Supported a 200 with the body `{}`.
2. Choose Supported.
3. Let requests answer normally and press Retry.

Expected: "Something went wrong" and Retry replace the table and its dropdown; the rest of the page
works. After Retry, the dropdown is back on All Volumes and 12 rows load after a skeleton.

Checked by: automated

### Compare mode replaces the button and adds checkboxes (T9, T21, T22, T28)

1. Open the page and choose Supported.
2. Press "Compare volumes".
3. Press "Cancel".

Expected: before step 2 there are no checkboxes, and "Compare volumes" is directly left of Filters. After
step 2 it is gone. "0 of 2 selected", "Cancel" with the focus, a disabled "Compare" and Filters are there,
the filter is still Supported, and each of the 4 rows starts with an empty checkbox named after its Volume
ID. After step 3 the seven columns and "Compare volumes", now with the focus, are back.

Checked by: automated

### Clicking a row ticks and unticks it (T22, T23, T29)

1. Open the page and press "Compare volumes".
2. Click the Current Size of orders-db-data.
3. Click the checkbox of ml-training-cache.
4. Click the Current Size of orders-db-data again.

Expected: after step 2 its checkbox is ticked, navy with a white check mark, the rest of the row looks as
before, and the line reads "1 of 2 selected". After step 3 it reads "2 of 2 selected" and "Compare" is
enabled. After step 4 only ml-training-cache is ticked and "Compare" is disabled.

Checked by: automated

### Volumes can be ticked by keyboard (T23)

1. Open the page, press "Compare volumes" and press Tab until the checkbox of orders-db-data has the focus.
2. Press Space twice.

Expected: the checkbox has a visible focus outline. The first press ticks it and the second unticks it.

Checked by: automated

### The Volume ID and the info icon do not tick a row (T11, T12, T23, T25)

1. Open the page, press "Compare volumes" and tick ml-training-cache.
2. Press the info icon of orders-db-data.
3. Click `vol-0a1b2c3d4e5f60718`, then close the drawer.

Expected: step 2 shows the tooltip "No AutoScaler" and step 3 opens the drawer with that volume.
Afterwards the line still reads "1 of 2 selected" and only ml-training-cache is ticked.

Checked by: automated

### A third volume cannot be ticked (T24)

1. Open the page, press "Compare volumes" and tick orders-db-data and ml-training-cache.
2. Click the Current Size of staging-redis.
3. Untick orders-db-data and click the Current Size of staging-redis again.

Expected: after step 1 the other 10 checkboxes are disabled. Step 2 changes nothing. After step 3
ml-training-cache and staging-redis are ticked.

Checked by: automated

### Ticks survive a filter that hides them (T25)

1. Open the page, press "Compare volumes" and tick orders-db-data.
2. Choose Unsupported and tick legacy-app-root.
3. Choose All Volumes.

Expected: after choosing Unsupported the line reads "1 of 2 selected". After ticking legacy-app-root it
reads "2 of 2 selected" and "Compare" is enabled. After step 3 both volumes are ticked.

Checked by: automated

### The volumes are compared in the order they were ticked (T26)

1. Open the page and press "Compare volumes".
2. Tick ml-training-cache, then orders-db-data, and press "Compare".

Expected: a **Comparison** opens with ml-training-cache on the left and orders-db-data on the right.

Checked by: automated

### Closing the Comparison ends Compare mode (T27, T28)

1. Open the page, press "Compare volumes", tick two volumes and press "Compare".
2. Close the **Comparison** with Escape.
3. Press "Compare volumes".

Expected: after step 2 there are no checkboxes and "Compare volumes" has the focus. After step 3 nothing is
ticked and the line reads "0 of 2 selected".

Checked by: automated

### Escape does not end Compare mode (T27)

1. Open the page, press "Compare volumes", tick orders-db-data and press Escape.

Expected: orders-db-data is still ticked and the line reads "1 of 2 selected".

Checked by: automated

### Comparing needs a loaded table and two volumes (T21)

1. Delay `/api/volumes` and open the page, then let the answer arrive.
2. Make `/api/volumes` answer 500, reload, and wait for the automatic retries.
3. Open the page of an account with one volume.

Expected: "Compare volumes" is disabled while the table loads, enabled once the rows are there, and disabled
after steps 2 and 3.

Checked by: automated

### Cancelling while the table is loading keeps the focus (T28)

1. Open the page and press "Compare volumes".
2. Delay the answer for Supported, choose Supported and press "Cancel".

Expected: "Compare volumes" is disabled and the table has the focus.

Checked by: automated

### Ticks survive a failed load (T25, G5, G6)

1. Open the page, press "Compare volumes" and tick orders-db-data.
2. Make the answer for Supported a 500, choose Supported and wait for the automatic retries.
3. Let the request succeed and press Retry.

Expected: after step 2 "Couldn't load volumes" with Retry stands under the header, and the line still reads
"1 of 2 selected". After step 3 skeleton rows and then 4 rows, with orders-db-data ticked.

Checked by: automated

### A silent refresh keeps the ticks (T25, G2, G3)

1. Open the page, press "Compare volumes" and tick orders-db-data.
2. Leave the browser tab, delay the next answer, and return. Then let it arrive.

Expected: the rows and the tick stay throughout, and the line reads "1 of 2 selected".

Checked by: automated

### Reloading ends Compare mode (G9)

1. Open the page, press "Compare volumes", tick orders-db-data and reload.

Expected: there are no checkboxes, and "Compare volumes" is there.

Checked by: automated

### A crash ends Compare mode (T27, G10, G11)

1. Open the page, press "Compare volumes" and tick orders-db-data.
2. Make the answer for Supported a 200 with the body `{}` and choose Supported.
3. Let requests answer normally and press Retry.

Expected: after step 2 "Something went wrong" and Retry replace the table and its toolbar. After step 3 the
dropdown is on All Volumes, 12 rows load after a skeleton, and there are no checkboxes.

Checked by: automated

### The columns keep their proportions beside the checkboxes (T15)

1. Open the page in a 1440 x 900 window and press "Compare volumes".

Expected: the checkbox column is about 44 px wide. The other columns take 24, 15, 11, 10, 13, 15 and 12% of
the remaining width.

Checked by: automated

### The checkboxes stay in place beside the Volume column (T15)

1. Open the page in an 800 x 900 window and press "Compare volumes".
2. Scroll the table sideways to its end.

Expected: Review status is visible. The checkboxes and the whole Volume column are still on the left, without
covering each other, and the page has not scrolled sideways. The dropdown and all toolbar buttons fit.

Checked by: automated
