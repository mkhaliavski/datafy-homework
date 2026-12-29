# Volume Review

One page inside Datafy Fleet Manager. A storage analyst filters volumes, opens one in a drawer, saves
one review note per volume, and compares two volumes side by side. A React page (`src/client`) talks to
an Express API (`src/server`) that holds 12 fictional volumes in memory. Nothing changes anything in AWS.

## Read first

| Document | Read it before |
| --- | --- |
| `docs/code-standards.md` | writing any code |
| `docs/app-patterns.md` (global rules G1-G13) | building, changing or testing anything on the page, or writing a spec |
| `CONTEXT.md` (glossary) | naming anything, or writing a spec |
| the feature's own spec | touching that feature |

## Commands

Node 26. The server runs TypeScript directly, without a build.

| Command | Does |
| --- | --- |
| `npm run dev` | Page on http://localhost:5173, API on 3001. Editing server code restarts it and clears reviews |
| `npm run dev:empty-charts` | The same, with the sample dates as supplied: charts say "No Results" |
| `npm run dev:empty` | The same, with no volumes (`data/empty.json`) |
| `npm run dev:error` | The same, with a file that fails validation (`data/malformed.json`): every load fails |
| `npm run typecheck` | Types |
| `npm run lint` | ESLint |
| `npm run build` | Builds the page into `dist/` |
| `npm start` | The built page and the API on http://localhost:3001. Build first |
| `npm test` | All tests: `test:api` (Vitest: the API and `src/client/libs`), then `test:browser` (Playwright on a fresh build) |

Before finishing any change, `typecheck`, `lint`, `build` and `npm test` must all pass.

`dev` and `start` run the server with `--shift-dates`, which moves the sample dates in memory so that
the newest one is now. When charts say "No Results" after about three hours, restart the server.
`data/volumes.json` itself is never written.

Every `dev` command goes through `dev:app`, which passes its arguments to the server. `--data <file>`
chooses the data file. IF that file is missing or malformed, THEN the server logs why and still starts,
and every API request answers 500 with the code `volumes_unavailable`.

The server is API only. `start` adds `--serve-page`, which serves the built page on the same address;
the browser tests do the same through `servePage`. To host them on separate domains, the page is built
with `VITE_API_URL` and the API runs with `PAGE_ORIGIN` (see `README.md`). Leave both unset otherwise.

## Specs

Every feature has a **feature spec**: `src/client/features/<feature>/<name>.md`. It holds numbered
requirements, decisions with reasons, and test scenarios.

- It wins over tests and code. Never change a requirement or an expected result to make something
  pass: ask the user.
- Global rules are written once, in `docs/app-patterns.md`. Each feature spec has its own scenario
  for every global rule that applies to it, naming the rule's number. When a rule changes, search
  for its number to find every feature to update and test again.
- `Checked by: automated` marks a scenario proved by a test with the same title; `Checked by: agent`
  marks one checked in a browser. No mark means nobody has checked it yet.

While a feature or a change is being built, an **implementation spec** sits beside it:
`<name>.implementation.md`. It lists the files, their responsibilities and the progress. There are no
statuses: if the file exists, work remains; if it is gone, the feature is done. Delete it only after
every check above passes.

## Tests

- **API tests** live in `src/server/tests/`. They call `createApp(volumes)` through
  Supertest and fix the clock at `TEST_NOW`; `testVolumes(TEST_NOW)` gives the data for that time.
- **Browser tests** live in `e2e/`. Import `test` from `e2e/fixtures.ts`: every test gets its own
  server and data. `test.use({ volumes: [] })` starts one with other data, and
  `test.use({ isDataUsable: false })` one whose data file could not be used.
- Simulate failures and delays by intercepting requests in Playwright, and skip the automatic
  retries with its page clock. Never add test endpoints to the app.
- **Unit tests** cover only the client's own logic in `src/client/libs/`, beside the file they test.
- There are no component tests: they would repeat the browser tests.
