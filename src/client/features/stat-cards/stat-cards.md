# Stat cards

Two cards at the top of the fleet page that tell a storage analyst how many volumes the account has
and how many still **need review**. Each has its own endpoint: `GET /api/stats/total-volumes` and
`GET /api/stats/needs-review`.

## Requirements

- **S1** IF the page is open, THEN the cards show the number of volumes and the number that **need
  review** for the whole account, whatever the table's filter is. Initially 12 and 10.
- **S2** IF the account has no volumes, THEN both cards show 0.
- **S3** IF one card's request fails, THEN that card alone shows an error and Retry instead of its
  number.
- **S4** IF a card's number is not known yet, THEN a skeleton stands in its place, and the card's
  title and description stay.
- **S5** The cards read "Total volumes" with "All volumes in account", and "Needs review" with
  "Volumes without a saved review".
- **S6** The cards stand side by side from the left and are equally wide. They share the page's width,
  but neither is wider than 320 px.

## Decisions

- **One request per card.** The two can then fail and recover separately. Merging them later is
  possible.
- **The server counts on every request.** Nothing stores a count, so it cannot disagree with the
  volumes.
- **The cards are not controls.** Clicking one does nothing, and the keyboard does not stop on it.

## Scenarios

### The cards show the account's totals (S1, S5)

1. Open the page with the sample data.

Expected: "Total volumes", "All volumes in account" and 12; "Needs review", "Volumes without a saved
review" and 10.

Checked by: automated

### The server counts the volumes and those that need review (S1, S2)

1. Request `/api/stats/total-volumes` and `/api/stats/needs-review` with the sample data.
2. Request both with no volumes.

Expected: 12 and 10, then 0 and 0.

Checked by: automated

### The cards stay compact in a wide window (S6)

1. Open the page in a 1440 x 900 window.
2. Make the window 800 px wide.

Expected: after step 1 both cards are 320 px wide, side by side. After step 2 they are still side by
side and equally wide, but narrower.

Checked by: automated

### The filter does not change the cards (S1)

1. Open the page.
2. Choose Supported in the Volume view dropdown and wait for its 4 rows.

Expected: the cards still show 12 and 10.

Checked by: automated

### An empty account shows zeros (S2)

1. Open the page with no volumes.

Expected: both cards show 0.

Checked by: automated

### A card shows a skeleton until its number arrives (S4)

1. Delay the answer of `/api/stats/needs-review`.
2. Open the page.

Expected: "Needs review" keeps its title and description and shows a skeleton instead of a number.
"Total volumes" shows 12.

Checked by: automated

### One card fails and recovers (S3, G4, G5, G6)

1. Make `/api/stats/needs-review` answer 500.
2. Open the page and wait for the three automatic retries, about 7 seconds.
3. Let the request succeed and press Retry in the card.

Expected: during the retries the card shows a skeleton. After them it shows "Couldn't load" and Retry
below its title and description, while "Total volumes" shows 12. After Retry the skeleton returns,
then 10.

Checked by: automated

### Returning to the tab refreshes the cards silently (G2, G3)

1. Open the page and wait for both numbers.
2. Leave the browser tab. Make the next answer of `/api/stats/needs-review` 9, and delay it.
3. Return to the tab.

Expected: 10 stays on screen, without a skeleton, until 9 replaces it.

Checked by: automated

### A failed refresh replaces the number with the error (G2, G5)

1. Open the page and wait for both numbers.
2. Leave the browser tab, make `/api/stats/total-volumes` answer 500, and return.
3. Wait for the three automatic retries.

Expected: 12 stays during the retries. Then "Total volumes" shows "Couldn't load" and Retry, and
"Needs review" still shows 10.

Checked by: automated

### A crash stays inside its card (G10, G11)

1. Make `/api/stats/total-volumes` answer 200 with the body `null`.
2. Open the page.
3. Let the request answer normally and press Retry.

Expected: that card alone shows "Something went wrong" and Retry; the other shows 10. After Retry a
skeleton, then 12.

Checked by: automated
