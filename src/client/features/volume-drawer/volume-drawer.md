# Volume drawer

A panel over the fleet page in which a storage analyst inspects one volume: its details, eligibility
notes, tags and **Utilization** over time. There the analyst also writes a **Review note** for a volume
that **Needs review**, and reads the saved **Review** of one that is **Reviewed**. The drawer opens from a
Volume ID in the volumes table. It uses `GET /api/volumes/:id`, `GET /api/volumes/:id/utilization?range=`
and `POST /api/volumes/:id/review`.

## Requirements

Opening and closing:

- **D1** The drawer starts closed. IF the analyst activates a Volume ID, by mouse or keyboard, THEN it
  opens with that volume. It slides in from the right in about 200 ms, and slides out the same way when it
  closes, with its content unchanged until it is gone. The dimming fades in and out with it. For people
  who have turned animations off, it appears and disappears at once.
- **D2** IF the drawer is open, THEN the page behind it is dimmed and neither the mouse nor the keyboard
  can use it. Keyboard focus stays inside the drawer.
- **D3** IF the analyst presses the X button or Escape, THEN the drawer closes. Nothing else closes it;
  pressing the dimmed page does nothing. IF the list of time ranges is open, THEN Escape closes only
  that list. IF a **Review** is being saved, THEN X and Escape do not close it either (D30).
- **D4** IF the drawer opens, THEN the drawer itself has the keyboard focus, not a button in it. IF it
  closes, THEN focus returns to the Volume ID that opened it, or to the table if that Volume ID is no
  longer there.
- **D5** Every opening starts at the top of the content, with the range on "Last 3 hours".

Content, in this order:

- **D6** The title is the Volume ID, which is shown from the first moment. The Name tag stands beneath
  it, or "No Name tag" in secondary text if the volume has none. Both lines and the X button stay in place
  while the rest scrolls.
- **D7** One label and value per row, in this order: Volume ID, Instance ID, Region, Volume Type, State,
  Last attached (UTC), Utilization, Used, Current Size, Original Size, IOPS, Throughput, Cluster, Node
  Group, Eligibility, AutoScale status, Review status. Sizes and Used are in GiB; IOPS and Throughput are
  plain numbers. Review status reads "Needs review" or "Reviewed".
- **D8** "Eligibility notes" lists each note's title and text, in the order the server sends them.
- **D9** "Volume tags" lists every tag's key and value, the Name tag included, in the order the server
  sends them. A chip beside the title shows how many there are.
- **D10** IF a volume has no eligibility notes or no tags, THEN that section says "N/A". The chip then
  shows 0.
- **D11** "Utilization over time" shows two charts, one above the other: "Utilization (%)" and "Usage
  (GiB)". Each has a text summary for screen readers with the range and the latest, lowest and highest
  value.
- **D12** The range dropdown offers "Last 3 hours" and "Last 24 hours" and changes only the drawer's
  charts. The server selects the samples. A range counts back from the time of the request and includes
  both of its ends.
- **D13** IF the volume has no sample in the range, THEN each chart shows "No Results".

Loading and failures:

- **D14** IF the details are loading, THEN the title, the labels and the section titles are already there
  and only the values are skeletons. The notes and the tags show two skeleton rows each, and the chip is
  hidden.
- **D15** The details and the charts load and fail separately. IF the details fail, THEN one error with
  one Retry replaces the rows, the notes and the tags, and the space of the Name tag is empty. The title
  and the charts stay.
- **D16** IF the charts fail, THEN one error with one Retry takes exactly the space of both charts. The
  section's title, its dropdown and the details stay.
- **D17** IF the server says that the volume does not exist, on opening or on a background refresh, THEN
  "Volume not found" replaces everything below the title, charts included, without Retry.
- **D18** The server rejects a request for a volume that does not exist, and a request for samples with
  no range or an unknown one.

Look:

- **D19** The drawer is 428 px wide and as tall as the window. Each chart card is 160 px tall, with its
  heading and padding, and the two are 12 px apart.
- **D20** Long values wrap in full. The drawer never scrolls sideways.

Review, which part shows:

- **D21** IF the volume's details are on screen and it **Needs review**, THEN a form stands in the drawer's
  footer and stays there while the content scrolls. It holds an input labelled "Review note", a counter and
  a "Save review" button.
- **D22** IF the details are loading, have failed or crashed, or the volume does not exist, THEN there is no
  form, no saved **Review** and no footer.
- **D23** IF the volume is **Reviewed**, THEN there is no footer. A "Review" section at the end of the
  content, below the charts, shows the **Review note**, then a table with one row and the columns Type
  ("Review"), By and Start Time (UTC). Nothing there edits, removes or repeats the **Review**. The section is
  a white card like the chart cards, with a grey note icon beside its title and the note in italics.
- **D24** The saved note is shown in full, with its line breaks. Long words wrap.

Review, writing:

- **D25** The counter reads like "12 / 500". It counts the note without its leading and trailing spaces and
  line breaks, and an emoji such as 👍 counts as one character. Text over the limit is never cut off.
- **D26** IF the analyst leaves the input or presses "Save review" with a blank note, THEN "Review note is
  required" appears directly below the input. With more than 500 characters it is "Use 500 characters or
  fewer". Nothing is sent and the text stays. From then on the message follows what is typed, and
  disappears once the note is valid. IF "Save review" was pressed, THEN the input gets the focus.
- **D27** IF the drawer closes, THEN the typed note is discarded without a question. The next opening, of
  any volume, starts with an empty input and no message.
- **D28** IF the form disappears because the details failed or crashed, THEN the typed note is there again
  when the form returns.

Review, saving:

- **D29** IF a save is in progress, THEN the button shows a spinner and "Saving…" and is disabled, and the
  note stays but cannot be changed. The same note is never sent twice.
- **D30** IF a save is in progress, THEN the drawer cannot be closed: X is disabled and Escape does nothing.
- **D31** IF a save succeeds, THEN the drawer stays open and the saved **Review** replaces the form. The
  content scrolls to the "Review" section, which gets the focus, and a "Review saved" toast appears.
- **D32** IF a save succeeds, THEN the Review status in the drawer and in the table, and the **Needs
  review** count, update. **Eligibility**, its counts, **AutoScale status** and all other details stay.
- **D33** IF a save fails, THEN an error toast gives the reason, the note stays, and "Save review" can be
  pressed again. No message appears in the form. A save is never repeated automatically, and one without an
  answer after 10 seconds has failed.
- **D34** The reasons are "This volume has already been reviewed", "Volume not found", the two texts of D26
  if the server rejects the note, and "Couldn't save the review. Try again." for anything else.
- **D35** IF a background refresh finds that someone else has reviewed the volume, THEN their **Review**
  replaces the form and the typed note is lost. The scroll position does not move. IF the focus was in the
  form, THEN it moves to the drawer itself.

Review, on the server:

- **D36** A save stores the note without its leading and trailing spaces and line breaks, "Automation" as
  By and the server's current time as Start Time. It changes nothing else, and answers with the volume's
  updated details.
- **D37** The server rejects, and saves nothing for, a volume that does not exist, one that is already
  **Reviewed**, and a note that is missing, not text, blank or longer than 500 characters. It checks in
  this order. A request body that cannot be read counts as a missing note.

Review, look:

- **D38** The input is about three lines tall; a longer note scrolls inside it. The button is at least 44 px
  tall.

## Decisions

- **The page behind is blocked and dimmed.** The design calls the drawer a modal. To inspect another
  volume, the analyst closes the drawer and opens the next one. Rejected: keeping the table's Volume IDs
  clickable behind it, which nobody asked for and which made closing complicated.
- **Pressing the dimmed page does not close the drawer.** The design names only the close button and
  Escape. The drawer holds a note that closing discards without asking, so a stray press must not
  close it.
- **The title is the Volume ID, not the Name tag.** It is known before anything loads, every volume has
  one, and the table leads with it too. A Name tag can have 100 characters. The ID is also the first row,
  as on the real Fleet Manager volume page.
- **One label and value per row.** The real page puts two pairs side by side on a wide screen. In 428 px
  that would break Volume IDs in the middle.
- **The rows keep the order of the assignment's list.** The cost: Eligibility stands near the end.
- **The Name tag appears twice on purpose.** Under the title it says which volume this is, or that the
  volume has no name. "Volume tags" lists and counts every tag, and Name is one of them. Rejected: leaving
  it out of the list, where the count would be wrong and a volume with only a Name tag would seem to have
  none.
- **Each chart card is 160 px tall, not the chart in it.** The design asks for panels of about 160 px,
  and the fleet charts count the same way. The chart itself gets about 93 px, so its vertical axis has
  only a few labels.
- **Details and charts are separate requests.** The charts can fail or change their range without
  touching the details.
- **The whole form is in the footer.** The design keeps "the review action" there. The input, its message
  and the button are then always visible together, and the analyst can write while looking at the charts.
  The cost is about 200 px of the drawer's height.
- **The saved Review is in the content, last.** The design puts only the action in the footer, and the
  assignment lists the saved note after the charts. The cost is scrolling down to read it, which is why a
  save scrolls there.
- **The Review card has neutral colours.** A **Review** records that a person looked at the volume, not that
  the volume is fine, so the card has no green and no check mark. Only the Review status keeps them, as the
  design asks.
- **The form waits for the details.** Until they arrive, nobody knows whether the volume **Needs review**.
  A form or its skeleton would appear and vanish again on every **Reviewed** volume.
- **The form shows only validation messages; a failed save shows a toast.** The note and the button stay, so
  pressing the button again is the retry. The cost is that the reason disappears with the toast. A Retry
  button in the toast was rejected: it could permanently save an older version of the note.
- **The drawer cannot be closed during a save.** A save that fails after closing would lose the note. The
  cost is a wait of at most 10 seconds.
- **A Review is final.** The assignment allows one per volume, with no edit or second review.
- **A repeated save can report "already reviewed" for the analyst's own Review.** It happens when the server
  saved the first attempt but its answer was lost. The saved **Review** appears at the next refresh.

## Scenarios

Unless a step says otherwise, scenarios use the sample data and the volume orders-db-data,
`vol-0a1b2c3d4e5f60718`. "The table's filter" is the Volume view dropdown, and "the
save" is `POST /api/volumes/:id/review`.

### A Volume ID opens its details (D1, D6, D7)

1. Open the page.
2. Click `vol-0a1b2c3d4e5f60718`.

Expected: after step 1 there is no drawer. After step 2 the drawer's title is "vol-0a1b2c3d4e5f60718"
with "orders-db-data" beneath it. Its rows are, in order: Volume ID vol-0a1b2c3d4e5f60718, Instance ID
i-0b7e1c9a2d4f58601, Region us-east-1, Volume Type gp3, State in-use, Last attached (UTC) with the date
from the data, Utilization 12%, Used 120 GiB, Current Size 1,000 GiB, Original Size 1,000 GiB, IOPS
3,000, Throughput 125, Cluster prod-eks, Node Group prod-ng-general, Eligibility Supported, AutoScale
status No AutoScaler, Review status Needs review.

Checked by: automated

### Notes and tags are listed in full (D8, D9)

1. Open `vol-0a1b2c3d4e5f60718`.

Expected: "Eligibility notes" lists "Low utilization" with "12% of 1,000 GiB is used", then "No AutoScale
rule" with "No rule matches this volume yet". "Volume tags" has the chip "3" and lists Name
orders-db-data, CSIVolumeName pvc-305e5d66-3e2d-4ff7-9ddb-18e32a1ac2ad and Team payments.

Checked by: automated

### A reviewed volume says so (D7)

1. Open `vol-05a9c1d7e3b48f260`.

Expected: the row Review status reads "Reviewed".

Checked by: automated

### Missing values read "N/A" (D7, D13, G7)

1. Open `vol-0c47e8b15a2d9f630`, which has no Name tag, attachment date or samples.
2. Close it and open `vol-0f1c7a9e5d3b28640`, which has no instance, cluster or node group.

Expected: after step 1 "No Name tag" stands beneath the title in secondary text; Last attached,
Utilization and Used read "N/A"; each chart shows "No Results". After step 2 Instance ID, Cluster and
Node Group read "N/A".

Checked by: automated

### A volume without notes and tags (D10)

1. Start the server with one volume that has no eligibility notes and no tags, and open it.

Expected: both sections say "N/A" and the chip beside "Volume tags" shows 0.

Checked by: automated

### The charts show the volume's last 3 hours (D11, D12)

1. Open `vol-0a1b2c3d4e5f60718`.

Expected: the dropdown reads "Last 3 hours". Two charts, one above the other, have these summaries:
"Utilization, last 3 hours: latest 12%, lowest 12%, highest 14%." and "Usage, last 3 hours: latest 120
GiB, lowest 120 GiB, highest 140 GiB."

Checked by: automated

### Changing the range reloads only the drawer's charts (D12, G1)

1. Open `vol-0a1b2c3d4e5f60718` and wait for everything to load.
2. Delay the answer for its `range=24h` and choose "Last 24 hours" in the drawer.
3. Let the answer arrive.
4. Choose "Last 3 hours" again.

Expected: after step 2 both charts in the drawer show skeletons, and the details stay. After step 3 the
summaries read "Utilization, last 24 hours: latest 12%, lowest 8%, highest 14%." and "Usage, last 24
hours: latest 120 GiB, lowest 80 GiB, highest 140 GiB." After step 4 the 3-hour charts appear at once,
without skeletons. The fleet charts stay on "Last 3 hours" and send no request.

Checked by: automated

### A slow answer never appears under another range (G1)

1. Open `vol-0a1b2c3d4e5f60718`, delay the answer for its `range=24h`, and choose "Last 24 hours".
2. Choose "Last 3 hours" before it arrives, then let it arrive.

Expected: the dropdown reads "Last 3 hours" and both summaries still say "last 3 hours".

Checked by: automated

### Another volume never shows the previous one's data (D5, D14, G1)

1. Open `vol-0a1b2c3d4e5f60718`, choose "Last 24 hours" and scroll to the end.
2. Close the drawer. Delay every answer for `vol-0b6e4d1a7c9f32850`, and open that volume.
3. Let the answers arrive.

Expected: after step 2 the title is "vol-0b6e4d1a7c9f32850", the content is at its top and the range is
"Last 3 hours". Every label and section title is there; all values, the Name tag and both charts are
skeletons, with two skeleton rows each under the notes and the tags, and no chip. Nothing of
orders-db-data is on screen. After step 3 the Name tag "legacy-app-root" and Utilization 64% appear.

Checked by: automated

### A volume opened again appears at once (G1)

1. Open `vol-0a1b2c3d4e5f60718`, wait for everything to load, and close it.
2. Open it again within a minute.

Expected: the details and charts are there without skeletons, and no request is sent.

Checked by: automated

### X and Escape close the drawer, the dimmed page does not (D2, D3)

1. Open a volume and click the dimmed page where another Volume ID is.
2. Open the drawer's range list and press Escape.
3. Press Escape again.
4. Open the volume again and click X.

Expected: after step 1 the drawer still shows the first volume. After step 2 only the list has closed.
After steps 3 and 4 the drawer is closed.

Checked by: automated

### The keyboard stays in the drawer and returns to the table (D1, D2, D4)

1. Move the focus to a Volume ID with Tab and press Enter.
2. Press Tab until the focus has passed every control of the drawer once.
3. Press Escape.

Expected: after step 1 the drawer is open and has the focus itself; none of its buttons does. In step 2
the focus never reaches the page behind. After step 3 it is on the Volume ID of step 1.

Checked by: automated

### Focus returns to the table when the Volume ID is gone (D4)

1. Open a volume. Leave the browser tab, make `/api/volumes` answer 500, and return.
2. Wait until the table shows its error, then press Escape.

Expected: the drawer closes and the focus is on the table's section, not lost at the top of the page.

Checked by: automated

### The drawer slides in and out (D1)

1. Open a volume, then close it.
2. Turn on "reduce motion" in the operating system or browser, then open and close a volume again.

Expected: in step 1 the drawer moves in from the right edge in about 200 ms, and out again in the same
time, still showing the volume while it moves. The dimming fades with it. In step 2 it appears and
disappears without moving.

Checked by: automated

### The drawer has the design's sizes and wraps long text (D6, D19, D20)

1. In a 1440 x 900 window, open `vol-05a9c1d7e3b48f260`, whose Name tag has about 100 characters.
2. Scroll the content to its end.
3. Make the window 800 px wide.

Expected: the drawer is 428 px wide and 900 px tall. Each chart card is 160 px tall, 12 px apart. The
Name tag is shown whole, on several lines, in the header and among the tags, and nothing scrolls
sideways. The title and X stay in place during step 2. After step 3 the drawer is still 428 px wide.

Checked by: automated

### Dates are UTC calendar dates (G8)

1. In a browser whose time zone is not UTC, open a volume that was last attached at 2026-02-10T22:41:00Z.

Expected: Last attached (UTC) reads "10 Feb 2026". Each chart says "UTC" once.

Checked by: automated

### The details fail and recover (D15, G4, G5, G6)

1. Make `/api/volumes/vol-0a1b2c3d4e5f60718` answer 500 and open that volume.
2. Wait for the three automatic retries, about 7 seconds.
3. Let the request succeed and press Retry.

Expected: skeletons show during the retries. After them one "Couldn't load volume details" with one Retry
replaces the rows, notes and tags. The title, both charts and the X button stay and work, and so does the
page behind once the drawer is closed. After Retry the skeletons return, then the details.

Checked by: automated

### The charts fail and recover (D16, G4, G5, G6)

1. Make `/api/volumes/vol-0a1b2c3d4e5f60718/utilization` answer 500 and open that volume.
2. Wait for the three automatic retries.
3. Let the request succeed and press Retry.

Expected: skeletons show during the retries. After them one "Couldn't load utilization" with one Retry
takes the space of both charts, 332 px, so the content keeps its height. The details, the section's title
and its dropdown stay. After Retry the skeletons return, then the charts.

Checked by: automated

### A volume that does not exist (D17)

1. Make both requests for `vol-0a1b2c3d4e5f60718` answer 404 with the code `volume_not_found`, and open
   that volume.

Expected: at once, without automatic retries, "Volume not found" stands below the title. There are no
rows, notes, tags, charts or Retry. X closes the drawer.

Checked by: automated

### A volume that disappears while it is open (D17, G2)

1. Open a volume and wait for everything to load.
2. Leave the browser tab, make both of its requests answer 404 with the code `volume_not_found`, and
   return.

Expected: "Volume not found" replaces the details and the charts, without Retry.

Checked by: automated

### Returning to the tab refreshes the drawer silently (G2, G3)

1. Open `vol-0a1b2c3d4e5f60718` and scroll until "Volume tags" is at the top.
2. Leave the browser tab. Make its next details answer say Utilization 13%, and delay it.
3. Return to the tab, then let the answer arrive.

Expected: the details and the charts are requested again. Until the answer arrives 12% stays, without
skeletons; then it reads 13%. The scroll position does not move.

Checked by: automated

### A failed refresh replaces the details with the error (D15, G2, G5)

1. Open a volume and wait for everything to load.
2. Leave the browser tab, make its details answer 500, and return.
3. Wait for the three automatic retries.

Expected: the details stay during the retries. Then "Couldn't load volume details" with Retry replaces
them, and the charts stay.

Checked by: automated

### Reloading the page closes the drawer (G9)

1. Open a volume and reload the page.

Expected: the drawer is closed.

Checked by: automated

### A crash in the details stays inside the drawer (G10, G11)

1. Make `/api/volumes/vol-0a1b2c3d4e5f60718` answer 200 with the body `null` and open that volume.
2. Close the drawer and open `vol-0b6e4d1a7c9f32850`.
3. Close it, open the first volume again, let the request answer normally and press Retry.

Expected: after step 1 "Something went wrong" with Retry replaces everything below the title, and the
title and X stay. After step 2 the second volume shows its details. After step 3 the first volume loads
again, starting with skeletons.

Checked by: automated

### A crash in the charts leaves the details alone (G10, G11)

1. Open `vol-0a1b2c3d4e5f60718`, make its `range=24h` answer 200 with the body `null`, and choose "Last
   24 hours".
2. Let the request answer normally and press Retry.

Expected: after step 1 "Something went wrong" with Retry replaces the charts section, including its title
and dropdown, and the details stay. After step 2 the section returns on "Last 3 hours", starting with
skeletons.

Checked by: automated

### The server returns a volume without its samples (D7)

1. Request `/api/volumes/vol-05a9c1d7e3b48f260`.

Expected: 200 with every detail of that volume and its **Review**, as in the data file, and no
`utilizationHistory`.

Checked by: automated

### The server returns only the samples in the range (D12, D13)

1. With the clock at 2026-02-11 12:00 UTC, request `vol-0a1b2c3d4e5f60718`'s utilization with `range=3h`.
2. Request it with `range=24h`.
3. Request `vol-0c47e8b15a2d9f630`'s utilization with `range=24h`.

Expected: 7 samples from 09:00 to 12:00, then 48 samples from 12:30 the day before to 12:00, both in time
order and ending with 12% and 120 GiB. Step 3 answers 200 with no samples.

Checked by: automated

### The server rejects unknown volumes and ranges (D18)

1. Request `/api/volumes/vol-unknown`, then `/api/volumes/vol-unknown/utilization?range=3h`.
2. Request `vol-0a1b2c3d4e5f60718`'s utilization without a range, then with `range=7d`.

Expected: both requests of step 1 answer 404 with the code `volume_not_found`. Both of step 2 answer 400
with the code `invalid_value` and the path `["range"]`.

Checked by: automated

### A note is saved (D21, D23, D31, D32, G13)

1. Open the volume, type "  Low usage, ask the payments team  " and press "Save review".
2. Close the drawer.

Expected: the form disappears. The content has scrolled to the "Review" section, which has the focus and
shows "Low usage, ask the payments team" and a row with Review, Automation and today's UTC date. The toast
says "Review saved". Review status reads "Reviewed"; Eligibility is still Supported and AutoScale status No
AutoScaler. After step 2 the volume's row reads "Reviewed", "Needs review" shows 9, "Total volumes" 12, and
the filter still offers 12, 4, 3 and 5 volumes.

Checked by: automated

### A save refetches only what it can affect (D32, G13)

1. Choose "Supported" in the table's filter, open the volume, and wait for everything to load.
2. Save a note, and count the requests that follow it.

Expected: the volume's details, the **Needs review** count and the table are requested again, with no
skeletons. The total count and both utilization endpoints are not. Choosing All Volumes afterwards never
shows the volume as "Needs review".

Checked by: automated

### A reviewed volume shows its Review and no form (D23)

1. Open `vol-02d8f5b3a1e7c6940`.

Expected: below the charts, "Review" shows "Retained for an audit; revisit next quarter." and a table with
the headers Type, By and Start Time (UTC) and the row Review, Automation and the date from the data. The
drawer has no input, no "Save review" and no button to edit or remove the **Review**.

Checked by: automated

### Start Time is a UTC calendar date (G8)

1. In a browser whose time zone is Asia/Tokyo, open a volume that was reviewed at 2026-02-10T22:41:00Z.

Expected: Start Time (UTC) reads "10 Feb 2026".

Checked by: automated

### Line breaks and long words are kept (D24)

1. Save a note of two lines, the second a single word of 200 characters.

Expected: both lines are shown whole, one below the other. The long word wraps and nothing scrolls sideways.

Checked by: automated

### There is no form until the details arrive (D22, G1)

1. Delay the details of the volume and open it.
2. Let them arrive.
3. Close the drawer, delay the details of `vol-02d8f5b3a1e7c6940`, open it, and let them arrive.

Expected: after step 1 the details are skeletons and there is no input, no "Save review" and no "Review"
section. After step 2 the form is there. In step 3 the form never appears.

Checked by: automated

### The counter counts what will be saved (D25)

1. Open the volume. Type three spaces, "Hello 👍" and three spaces.
2. Replace it with 501 letters.

Expected: the counter reads "0 / 500" at first, "7 / 500" after step 1 and "501 / 500" after step 2, with
all 501 letters still in the input.

Checked by: automated

### A blank note is not sent (D26)

1. Open the volume and press "Save review".
2. Type spaces only.
3. Type "Checked".

Expected: after step 1 "Review note is required" stands directly below the input, which has the focus and is
marked as invalid for screen readers. It is still there after step 2 and gone after step 3. No save was sent
and no toast appeared.

Checked by: automated

### Leaving the input checks the note (D26)

1. Open the volume, focus the input with Tab, and leave it with Tab.
2. Type 501 letters, then remove one.

Expected: no message shows before the input is left. After it, "Review note is required" appears. With 501
letters the message is "Use 500 characters or fewer", and with 500 it is gone.

Checked by: automated

### Closing discards the note (D27)

1. Open the volume, type "Draft" and press Escape.
2. Open the same volume again.
3. Leave the input blank so that its message appears, close the drawer and open
   `vol-0b6e4d1a7c9f32850`.

Expected: no question is asked. After steps 2 and 3 the input is empty, the counter reads "0 / 500" and
there is no message.

Checked by: automated

### A save in progress blocks the form and the drawer (D29, D30)

1. Open the volume, delay the answer of the save, type "Checked" and press "Save review" twice quickly.
2. Try to type, press Escape, and click X.
3. Let the answer arrive and press Escape.

Expected: after step 1 the button shows a spinner and "Saving…" and is disabled, and one request was sent.
After step 2 the note is still "Checked" and the drawer is open, with X disabled. In step 3 the saved
**Review** appears, and Escape closes the drawer.

Checked by: automated

### A failed save keeps the note and can be repeated (D33, D34, G13)

1. Open the volume, make the save answer 500, type "Checked" and press "Save review".
2. Wait 10 seconds.
3. Let the save succeed and press "Save review" again.

Expected: after step 1 an error toast says "Couldn't save the review. Try again."; the form shows no message,
the note is still "Checked", the button is enabled and Review status reads "Needs review". Exactly one save
was sent, also after step 2, when the toast is gone. After step 3 the saved **Review** shows "Checked".

Checked by: automated

### A save without an answer fails after 10 seconds (D33)

1. Open the volume, never answer the save, type "Checked" and press "Save review".
2. Wait 10 seconds.

Expected: until then the form shows "Saving…". Then the toast "Couldn't save the review. Try again." appears,
the note stays and the drawer can be closed.

Checked by: automated

### Someone else was faster (D33, D34, D35)

1. Open the volume and type "Mine".
2. Save the note "Theirs" for the same volume directly through the API, then press "Save review".
3. Leave the browser tab and return.

Expected: after step 2 an error toast says "This volume has already been reviewed", and "Mine" is still in the
input. After step 3 the "Review" section shows "Theirs", and the form and "Mine" are gone.

Checked by: automated

### The volume disappeared before the save (D34)

1. Open the volume, make the save answer 404 with the code `volume_not_found`, and save a note.

Expected: an error toast says "Volume not found" and the note stays.

Checked by: automated

### A refresh finds a Review while a note is being typed (D35, G2, G3)

1. Open the volume, scroll the content halfway, and type "Mine".
2. Leave the browser tab. Save "Theirs" for the volume through the API, and return.

Expected: without skeletons, the form disappears and the "Review" section holds "Theirs". The content has not
scrolled, no toast appears, and the drawer itself has the focus.

Checked by: automated

### A silent refresh leaves a typed note alone (G2, G3)

1. Open the volume, type "Draft", leave the browser tab and return.

Expected: the details are requested again. "Draft" stays in the input throughout.

Checked by: automated

### A typed note survives a failed refresh (D22, D28, G5, G6)

1. Open the volume and type "Draft".
2. Leave the browser tab, make the details answer 500, return, and wait for the automatic retries.
3. Let the details succeed and press Retry.

Expected: after step 2 the error with Retry shows and there is no form. After step 3 the form returns with
"Draft".

Checked by: automated

### A typed note survives a crash (D22, D28, G10, G11)

1. Open the volume and type "Draft".
2. Leave the browser tab, make the details answer 200 with the body `null`, and return.
3. Let the details answer normally and press Retry.

Expected: after step 2 "Something went wrong" with Retry shows and there is no form. After step 3 the form
returns with "Draft".

Checked by: automated

### A saved Review survives a reload, a typed note does not (D27, G9)

1. Save a note for the volume. Open `vol-0b6e4d1a7c9f32850` and type "Draft".
2. Reload the page and open both volumes in turn.

Expected: the first shows its saved **Review**. The second shows an empty form.

Checked by: automated

### Toasts work beside the open drawer (D31, D33)

1. Make the save answer 500 and save a note.
2. Click the X of the toast.

Expected: the toast is to the left of the drawer, not covered or dimmed, and is announced to screen readers.
After step 2 it is gone and the drawer is still open with the note.

Checked by: automated

### The form has the design's sizes (D21, D38)

1. In a 1440 x 900 window, open the volume and type ten lines.
2. Scroll the content to its end.

Expected: the input stays about three lines tall and scrolls inside. "Save review" is at least 44 px tall. The
form stays in place during step 2, and the end of the charts is not hidden behind it.

Checked by: automated

### A full review stays readable with the longest content (D19, D20, D24, D31, C4, C13, C15, G7)

1. In a 1440 x 900 window, compare `vol-05a9c1d7e3b48f260`, whose Name tag has about 100 characters, with
   `vol-0c47e8b15a2d9f630`, which has no Name tag and several missing values. Scroll the rows to their end.
2. Close the **Comparison**, open `vol-0a1b2c3d4e5f60718`, and save a note of 500 characters with line breaks
   and one word of more than 100 characters.
3. Reload the page. Repeat steps 1 and 2 in an 800 x 600 window, with `vol-0b6e4d1a7c9f32850` in step 2.

Look at a screenshot after each step.

Expected: nothing overlaps, is cut off or scrolls sideways. It is clear which value belongs to which volume,
and missing values do not look like errors. The "Review saved" toast does not cover the saved note. Colours,
fonts and spacing match the design.

Checked by: agent

### The server saves a Review and nothing else (D36)

1. With the clock at 2026-02-11 12:00 UTC, send the note "  Checked  " for the volume.
2. Request its details, the table and both counts.

Expected: step 1 answers 201 with the volume's details, whose **Review** is reviewed, "Checked", "Automation"
and 2026-02-11T12:00:00.000Z. In step 2 the details are the same as before the save except for the
**Review**; 9 of 12 volumes need review, and the eligibility counts are 4, 3 and 5.

Checked by: automated

### The server rejects invalid notes (D37)

1. Send, one at a time: no body, `{}`, the note 5, the note "   ", a note of 501 "👍", and a body that is not
   valid JSON.
2. Send a note of 500 "👍" with a space at each end.

Expected: each request of step 1 answers 400: the first three and the last with the code `invalid_type`, the
blank note with `too_small` and the long one with `too_big`. The volume still **Needs review**. Step 2
answers 201.

Checked by: automated

### The server rejects unknown volumes and repeat Reviews (D37)

1. Send the note "Checked" for `vol-unknown`, then a blank note for it.
2. Send the note "Again" for `vol-02d8f5b3a1e7c6940`, then a blank note for it.

Expected: both requests of step 1 answer 404 with the code `volume_not_found`. Both of step 2 answer 409 with
the code `already_reviewed`, and the volume keeps its saved **Review** unchanged.

Checked by: automated
