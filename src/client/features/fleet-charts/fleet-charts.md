# Fleet charts

The "Utilization over time" section of the fleet page, between the stat cards and the "Volume Review"
tab. It shows a storage analyst how full the account's volumes are together, and how that changed. It
uses `GET /api/fleet/utilization?range=`.

## Requirements

- **F1** Two charts show the whole fleet over time: "Utilization (%)", the average **Utilization**, and
  "Usage (GiB)", the total **Usage**. They ignore the table's filter.
- **F2** The charts stand side by side and are equally wide, at every window width the page supports.
- **F3** The server calculates each point from the volumes that have a sample at that exact time. A
  volume without one is left out, not counted as 0. Values are rounded to one decimal.
- **F4** The range dropdown offers "Last 3 hours" (default) and "Last 24 hours". A range counts back
  from the time of the request and includes both of its ends.
- **F5** IF the range changes, THEN only this section loads again. The drawer's range is independent.
- **F6** A note under the title says how many of the account's volumes have a sample in the selected
  range, such as "9 of 12 volumes with utilization data". With one volume in the account it reads
  "1 of 1 volume with utilization data".
- **F7** IF no volume has a sample in the range, THEN both charts show "No Results" and the note stays,
  such as "0 of 12 volumes with utilization data".
- **F8** IF the section is loading or has failed, THEN the note is hidden and its space stays empty. A
  background refresh keeps the note until the new data or an error replaces it.
- **F9** IF loading fails, THEN no chart is drawn. One error with one Retry takes exactly the space of
  both charts, so nothing below it moves. The title and the dropdown stay usable.
- **F10** Each chart has a text summary for screen readers with the range and the latest, lowest and
  highest value.
- **F11** IF a request has no range or an unknown one, THEN the server rejects it.

## Decisions

- **One request feeds both charts and the note.** They can never disagree. The cost is that they also
  fail together.
- **The note counts the selected range, not the whole history.** It describes the charts on screen, so
  it can change with the range.
- **"0 of 12" stays above empty charts.** It explains why they say "No Results".
- **The title stands on the page, without a card around the whole section.** Each chart is already a
  card, and a card inside a card adds a second border and shadow.
- **Each chart card is 180 px tall, with its heading and padding.** The design asks for this, and it
  leaves more of the window to the table. The chart itself gets about 110 px, so its vertical axis has
  only a few labels, such as 0%, 50% and 100%. Rejected: 180 px for the chart alone, which made each card
  247 px tall.
- **Total Usage can jump when a volume starts or stops reporting.** No disk filled up; the sum covers
  more or fewer volumes. This follows from F3, which the assignment prescribes.
- **Saving a Review does not reload the charts.** It cannot affect them.

## Scenarios

### The charts summarise the fleet's last 3 hours (F1, F4, F6, F10)

1. Open the page with the sample data.

Expected: the title "Utilization over time", the note "9 of 12 volumes with utilization data" and the
dropdown on "Last 3 hours". Two charts, "Utilization (%)" and "Usage (GiB)", with these summaries:
"Utilization, last 3 hours: latest 36.1%, lowest 36.1%, highest 36.6%." and "Usage, last 3 hours:
latest 2,510.8 GiB, lowest 2,510.8 GiB, highest 2,603 GiB."

Checked by: automated

### The server averages and adds up only the volumes that have a sample (F3, F6)

1. Take three volumes. A has samples at 10:00 (20%, 100 GiB) and 11:00 (30%, 150 GiB), B only at 11:00
   (50%, 50 GiB), and C has none.
2. Request `/api/fleet/utilization?range=3h` at 12:00.

Expected: two points in time order: 10:00 with 20% and 100 GiB, 11:00 with 40% and 200 GiB. The answer
says 2 of 3 volumes are covered.

Checked by: automated

### The server returns only the selected range (F3, F4)

1. Request the sample data with `range=3h`, with the clock at 2026-02-11 12:00 UTC, the time of its
   newest sample.
2. Request it with `range=24h`.

Expected: 7 points from 09:00 to 12:00, then 48 points from 12:30 the day before to 12:00. The last
point of both is 36.1% and 2,510.8 GiB. Both cover 9 of 12 volumes.

Checked by: automated

### The server rejects a missing or unknown range (F11)

1. Request `/api/fleet/utilization` without a range, then with `range=7d`.

Expected: both answer 400 with the code `invalid_value` and the path `["range"]`.

Checked by: automated

### Changing the range reloads only the charts (F5, F8, G1)

1. Open the page and wait for everything to load.
2. Delay the answer for `range=24h` and choose "Last 24 hours".
3. Let the answer arrive.
4. Choose "Last 3 hours" again.

Expected: after step 2 both charts show skeletons, the note is gone, and nothing below the section
moves. The stat cards stay as they are and send no request. After step 3 the summaries read
"Utilization, last 24 hours: latest 36.1%, lowest 34.3%, highest 36.6%." and "Usage, last 24 hours:
latest 2,510.8 GiB, lowest 2,288.9 GiB, highest 2,603 GiB." After step 4 the 3-hour charts appear at
once, without skeletons.

Checked by: automated

### A slow answer never appears under another range (G1)

1. Open the page, delay the answer for `range=24h`, and choose "Last 24 hours".
2. Choose "Last 3 hours" before it arrives, then let it arrive.

Expected: the dropdown reads "Last 3 hours" and both summaries still say "last 3 hours".

Checked by: automated

### The filter does not change the charts (F1)

1. Open the page.
2. Choose Supported in the Volume view dropdown and wait for its 4 rows.

Expected: the note and both summaries are unchanged.

Checked by: automated

### Times are shown in UTC (G8)

1. Open the page in a browser whose time zone is not UTC.
2. Point at the newest point of the Utilization chart.

Expected: both charts say "UTC" once. The axis shows whole UTC hours, such as "09:00". The box beside
the point shows its UTC date and time, such as "11 Feb, 12:00 UTC", and "36.1%".

Checked by: automated

### The charts stay side by side in a narrow window (F2)

1. Open the page in a 1440 x 900 window.
2. Make the window 800 px wide.

Expected: both times the charts are side by side, equally wide and 180 px tall with their headings, and
the page does not scroll sideways.

Checked by: automated

### Samples older than the range leave the charts empty (F6, F7)

1. Open the page with the sample data moved so that its newest sample is 4 hours old.
2. Choose "Last 24 hours".

Expected: first both charts show "No Results" and the note reads "0 of 12 volumes with utilization
data". After step 2 both charts show a line and the note reads "9 of 12 volumes with utilization data".

Checked by: automated

### An empty account has empty charts (F7)

1. Open the page with no volumes.

Expected: both charts show "No Results" and the note reads "0 of 0 volumes with utilization data".

Checked by: automated

### The charts fail and recover (F8, F9, G4, G5, G6)

1. Make `/api/fleet/utilization` answer 500.
2. Open the page and wait for the three automatic retries, about 7 seconds.
3. Let the request succeed and press Retry.

Expected: during the retries both charts show skeletons. After them one "Couldn't load utilization"
with one Retry replaces both charts, and the note is hidden. The title and dropdown stay, what is below
the section has not moved, and the stat cards show 12 and 10. After Retry the skeletons return, then
the charts and the note.

Checked by: automated

### Another range can be chosen after a failure (F9)

1. Make only `range=3h` answer 500, open the page and wait for the error.
2. Choose "Last 24 hours".

Expected: the error disappears, and the charts and note for the last 24 hours load.

Checked by: automated

### Returning to the tab refreshes the charts silently (F8, G2, G3)

1. Open the page and wait for the charts.
2. Leave the browser tab. Make the next answer cover 8 of 12 volumes, and delay it.
3. Return to the tab.

Expected: the charts and "9 of 12 volumes with utilization data" stay on screen, without skeletons,
until "8 of 12 volumes with utilization data" replaces the note.

Checked by: automated

### A failed refresh replaces the charts with the error (F8, F9, G2, G5)

1. Open the page and wait for the charts.
2. Leave the browser tab, make `/api/fleet/utilization` answer 500, and return.
3. Wait for the three automatic retries.

Expected: the charts and the note stay during the retries. Then the error with Retry replaces the
charts, and the note is hidden.

Checked by: automated

### Reloading the page resets the range (G9)

1. Open the page and choose "Last 24 hours".
2. Reload the page.

Expected: the dropdown reads "Last 3 hours", and both summaries say "last 3 hours".

Checked by: automated

### A crash stays inside the section (G10, G11)

1. Open the page, make `range=24h` answer 200 with the body `null`, and choose "Last 24 hours".
2. Let the request answer normally and press Retry.

Expected: after step 1 "Something went wrong" with Retry replaces the whole section, including its title
and dropdown, and the stat cards still show 12 and 10. After step 2 the section returns on "Last 3
hours", starting with skeletons.

Checked by: automated
