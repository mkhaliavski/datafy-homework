# Volume comparison

A window over the fleet page in which a storage analyst sees the details of two volumes side by side: a
**Comparison**. It helps to judge which of the two wastes more and whether Datafy can act on it, and leaves
that judgement to the analyst. The two volumes are picked in the **Compare mode** of the volumes table. It
uses `GET /api/volumes/:id`, once for each volume.

## Requirements

Opening and closing:

- **C1** IF the analyst asks to compare two volumes, THEN the **Comparison** opens with the title "Compare
  volumes". The volume ticked first is on the left.
- **C2** IF the **Comparison** is open, THEN the page behind it is dimmed and neither the mouse nor the
  keyboard can use it. Keyboard focus stays inside, and starts on the window itself, not on a button in it.
- **C3** IF the analyst presses the X button or Escape, or clicks outside the window, THEN it closes. Where
  the focus goes then is a rule of the volumes table (T28).

Content:

- **C4** Both Volume IDs stand at the top from the first moment, each with its Name tag beneath it, or "No
  Name tag" in secondary text. They, the title and the X stay in place while the rows scroll.
- **C5** Each row has a label and the value of each volume. The rows are, in order: Eligibility, AutoScale
  status, Current Size, Used, Utilization, Volume Type, IOPS, Throughput, State, Last attached (UTC),
  Region, Review status. Values look as they do in the drawer.
- **C6** IF both volumes have a value in a row and the two are shown differently, THEN the row has a light
  blue background, and screen readers hear "Different" with its label. A missing value is never a
  difference.
- **C7** IF at least one row is highlighted, THEN the line "Highlighted rows differ" stands above the rows.
- **C8** The **Comparison** only shows values. It has no score, no calculated gap, no hint which value is
  better, no charts, and nothing that opens or changes a volume.

Loading and failures:

- **C9** The two volumes load and fail separately. IF one is loading, THEN its Volume ID and all labels are
  already there, and its Name tag and values are skeletons.
- **C10** IF one volume fails to load, THEN an error with Retry stands beneath its Volume ID and its values
  are empty. The other volume keeps its values.
- **C11** IF the server says that a volume does not exist, THEN "Volume not found" stands beneath its Volume
  ID, without Retry, and its values are empty.
- **C12** IF the values of either volume are not on screen, THEN no row is highlighted.

Look:

- **C13** The window is centred, 720 px wide and at most as tall as the browser window. Rows that do not fit
  scroll inside it. The labels are on the left, with one column for each volume beside them.
- **C14** IF the browser window is narrower than 640 px, THEN the **Comparison** fills it, and each label
  stands above its two values, which stay side by side.
- **C15** Long values wrap in full. The **Comparison** never scrolls sideways.
- **C16** IF rows are hidden below the bottom edge, THEN a soft shadow lies along that edge. It disappears at
  the last row.

## Decisions

- **Twelve rows, not everything the drawer shows.** They answer, in this order: can Datafy act on the volume
  (**Eligibility**, **AutoScale status**), how much capacity is unused (sizes and **Utilization**, which
  mean little apart: 18% of 4,096 GiB leaves more unused than 12% of 1,000 GiB), how much performance is paid
  for (Volume Type, IOPS, Throughput), is the volume in use (State and Last attached, because a volume can be
  "in-use" on an instance stopped long ago), and where it is and whether somebody has looked at it. Instance
  ID, Cluster and Node Group identify a volume rather than compare it. Original Size, notes, tags and the
  **Review note** are in the drawer.
- **No calculated "Unused" row.** Fleet Manager has no such field, and it would come close to a score, which
  the assignment forbids.
- **Differences are marked in one neutral colour.** Red, green or arrows would judge the volumes. Rejected:
  numeric gaps, which need one volume to be the baseline.
- **Differences are judged on what is shown.** Two attachment times on the same day both read "11 Feb 2026".
  Marking them would point at a difference nobody can see.
- **"N/A" is never a difference.** A missing value says that nothing is known, not that the volumes differ.
- **No charts.** The assignment asks for values, and the drawer has the charts. The cost: two volumes at 30%
  look alike even if one of them is filling up.
- **The first ticked volume is on the left.** It is usually the one the other is measured against. The
  table's order was rejected, because the filter can hide a ticked volume.
- **Clicking outside closes it, unlike the drawer.** Nothing typed can be lost here. The cost of a stray click
  is ticking two volumes again.
- **Two separate requests instead of one for the pair.** They share their data with the drawer, and one
  failing volume does not hide the other. Rejected: an endpoint for the pair, which would repeat data the
  server already gives.
- **A narrow window moves the labels, not the volumes.** Two values side by side are the point of comparing.
  Rejected: one volume below the other, and scrolling sideways. The page behind still needs 800 px; only the
  **Comparison** adapts.

## Scenarios

Unless a step says otherwise, scenarios use the sample data. "Compare A with B" means: open the page, press
"Compare volumes", tick A, then B, and press "Compare". orders-db-data is `vol-0a1b2c3d4e5f60718` and
ml-training-cache is `vol-03f9d2a6c81b47e05`.

### Two volumes stand side by side (C1, C4, C5)

1. Compare orders-db-data with ml-training-cache.

Expected: the title is "Compare volumes". On the left is vol-0a1b2c3d4e5f60718 with "orders-db-data", on the
right vol-03f9d2a6c81b47e05 with "ml-training-cache". The rows are, in this order:

| Label | Left | Right |
| --- | --- | --- |
| Eligibility | Supported | Supported |
| AutoScale status | No AutoScaler | No AutoScaler |
| Current Size | 1,000 GiB | 4,096 GiB |
| Used | 120 GiB | 737 GiB |
| Utilization | 12% | 18% |
| Volume Type | gp3 | gp3 |
| IOPS | 3,000 | 16,000 |
| Throughput | 125 | 1,000 |
| State | in-use | in-use |
| Last attached (UTC) | the date from the data | the date from the data |
| Region | us-east-1 | us-west-2 |
| Review status | Needs review | Needs review |

Checked by: automated

### Rows that differ are highlighted (C6, C7)

1. Compare orders-db-data with ml-training-cache.

Expected: Current Size, Used, Utilization, IOPS, Throughput and Region have the light blue background, and
their labels are read with "Different". Eligibility, AutoScale status, Volume Type, State and Review status
have neither. "Highlighted rows differ" stands above the rows.

Checked by: automated

### Dates are compared as they are shown (C6, G8)

1. Start the server with two volumes last attached at 2026-02-11T07:30:00Z and 2026-02-11T10:05:00Z, and
   compare them.
2. Do the same with 2026-02-10T23:59:00Z and 2026-02-11T00:01:00Z.

Expected: after step 1 both read "11 Feb 2026" and the row is not highlighted. After step 2 they read "10 Feb
2026" and "11 Feb 2026" and it is.

Checked by: automated

### Equal volumes have no highlighted row (C6, C7)

1. Start the server with two volumes that differ only in Volume ID and Name tag, and compare them.

Expected: no row is highlighted, and "Highlighted rows differ" is not there.

Checked by: automated

### A missing value is not a difference (C4, C6, G7)

1. Compare orders-db-data with `vol-0c47e8b15a2d9f630`.

Expected: on the right "No Name tag" stands in secondary text, and Used, Utilization and Last attached read
"N/A". Those three rows are not highlighted. Current Size (1,000 GiB and 200 GiB) and Region (us-east-1 and
eu-west-1) are.

Checked by: automated

### The Comparison only shows values (C8)

1. Compare orders-db-data with ml-training-cache and press Tab through the whole window.

Expected: the only controls are the X and the info icons of the AutoScale statuses. There are no charts,
scores or links.

Checked by: automated

### X, Escape and a click outside close it (C3)

1. Compare two volumes and press X.
2. Compare them again and press Escape.
3. Compare them again and click the dimmed page.

Expected: it closes each time, and the click in step 3 does nothing else on the page.

Checked by: automated

### The keyboard stays in the Comparison (C2)

1. Compare two volumes.
2. Press Tab until the focus has gone round once.

Expected: after step 1 the window itself has the focus and the page behind is dimmed. In step 2 the focus never
reaches the page behind.

Checked by: automated

### The window has its size and keeps its top in place (C4, C13)

1. Open a 1440 x 900 window and compare orders-db-data with ml-training-cache.
2. Make the browser window 400 px tall and scroll the rows to their end.

Expected: after step 1 the window is 720 px wide and centred, with the labels on the left and two equal columns
beside them. After step 2 it is no taller than the browser window, and the title, the X and both Volume IDs
with their Name tags are still visible, together with Review status.

Checked by: automated

### A shadow shows that more rows are below (C16)

1. Open a 1440 x 900 window and compare orders-db-data with ml-training-cache.
2. Make the browser window 800 x 600 px.
3. Scroll the rows to their end, then back to the top.

Expected: after step 1 every row is visible and there is no shadow. After step 2 a shadow lies along the whole
bottom edge. In step 3 it is gone at the end and back at the top.

Checked by: automated

### A narrow window keeps the values side by side (C14, C15)

1. Compare orders-db-data with `vol-05a9c1d7e3b48f260`, which has the long Finance name.
2. Make the browser window 375 x 812 px.
3. Scroll the rows to their end.

Expected: the **Comparison** fills the browser window. Each label stands above its two values, which are side
by side. The Finance name is shown in full, nothing overlaps or is cut off, nothing scrolls sideways, and in
step 3 every row can be reached.

Checked by: automated

### Values are skeletons until they arrive (C9, C12, G1)

1. Delay the details of ml-training-cache and compare orders-db-data with it.
2. Let the answer arrive.

Expected: after step 1 both Volume IDs and all labels are there, the left values are shown, the right Name tag
and values are skeletons, and no row is highlighted. After step 2 the right values replace the skeletons and
the rows that differ are highlighted.

Checked by: automated

### Another pair never shows the previous values (G1)

1. Compare orders-db-data with ml-training-cache and close.
2. Delay the details of `vol-0b6e4d1a7c9f32850` and compare orders-db-data with it.

Expected: orders-db-data shows its values at once. The right side shows vol-0b6e4d1a7c9f32850 with skeletons,
and nothing of ml-training-cache.

Checked by: automated

### Volumes seen before appear at once (G1)

1. Compare orders-db-data with ml-training-cache and close.
2. Compare them again within a minute.
3. Close, wait more than a minute, delay all further answers, and compare them again.

Expected: after steps 2 and 3 all values are there at once, without skeletons. Step 2 requests no details; step
3 requests both.

Checked by: automated

### One volume fails and recovers (C10, C12, G4, G5, G6)

1. Make the details of ml-training-cache answer 500 and compare orders-db-data with it.
2. Wait for the three automatic retries, about 7 seconds.
3. Let the request succeed and press Retry.

Expected: during the retries, skeletons on the right. After them, "Couldn't load volume details" with Retry
stands beneath vol-03f9d2a6c81b47e05, its values are empty, the left values stay, and no row is highlighted.
After Retry, skeletons and then the values, and the rows that differ are highlighted.

Checked by: automated

### Both volumes fail separately (C9, C10, G5, G6)

1. Make the details of both volumes answer 500, compare them, and wait for the automatic retries.
2. Let the requests succeed and press Retry on the left.

Expected: after step 1 each Volume ID has its own error with Retry. After step 2 the left values load and the
right error stays.

Checked by: automated

### A volume that does not exist (C11, C12)

1. Make the details of ml-training-cache answer 404 with the code `volume_not_found` and compare
   orders-db-data with it.

Expected: "Volume not found" without Retry stands beneath vol-03f9d2a6c81b47e05 at once, its values are empty,
the left values are shown, and no row is highlighted.

Checked by: automated

### Returning to the tab refreshes both volumes silently (G2, G3)

1. Compare orders-db-data with ml-training-cache.
2. Leave the browser tab. Make the next details answer of orders-db-data say Utilization 18%, and delay it.
3. Return to the tab, then let the answer arrive.

Expected: both volumes are requested again. Until the answer arrives 12% stays, without skeletons. Then both
read 18% and Utilization is no longer highlighted. The scroll position does not move.

Checked by: automated

### A failed refresh replaces the values with the error (C10, C12, G2, G5, G6)

1. Compare orders-db-data with ml-training-cache.
2. Leave the browser tab, make the details of ml-training-cache answer 500, and return.
3. Wait for the three automatic retries.
4. Delay the next answer and press Retry.

Expected: its values stay during the retries. Then the error with Retry stands beneath its Volume ID, its values
are empty, and no row is highlighted. After step 4 it shows skeletons, not its old values.

Checked by: automated

### A Review saved in the drawer is in the Comparison (G13)

1. Open the page, press "Compare volumes" and tick orders-db-data and `vol-05a9c1d7e3b48f260`.
2. Open `vol-0a1b2c3d4e5f60718`, save a **Review note** and close the drawer.
3. Press "Compare".

Expected: Review status reads "Reviewed" for both volumes and the row is not highlighted.

Checked by: automated

### Reloading the page closes the Comparison (G9)

1. Compare two volumes and reload the page.

Expected: the **Comparison** is closed.

Checked by: automated

### A crash stays inside the Comparison (G10, G11)

1. Make the details of ml-training-cache answer 200 with the body `null` and compare orders-db-data with it.
2. Let the request answer normally and press Retry.

Expected: after step 1 "Something went wrong" with Retry replaces everything below the title. The title and X
stay, and the page behind has not crashed. After step 2 both volumes load again, starting with skeletons.

Checked by: automated
