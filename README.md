# Volume Review

A page inside Datafy Fleet Manager where a storage analyst filters cloud volumes, inspects one, saves a
review note, and compares two volumes side by side. Nothing here changes anything in AWS. The data is
12 fictional volumes.

## Start

Needs **Node 26 or newer**; older versions are not supported, and the server may not start on them.
With nvm, `nvm install` picks the version from `.nvmrc`.

```sh
npm install
npm run dev
```

Open http://localhost:5173.

To build the page and serve it together with the API, as one app without development tools:

```sh
npm run build
npm start
```

Open http://localhost:3001.

- **Reviews** are kept in memory: they survive a page refresh, and restarting the server clears them.
- **Empty charts after a while:** the sample data ends at the moment the server starts, so about three
  hours later "Last 3 hours" has nothing to show. Restart the server.
- **Ports:** both commands need port 3001 for the API, so stop one before you start the other.

## See the empty and error states

Each command starts the same app as `npm run dev`, with other data. Stop the running one with Ctrl+C
first.

| Command | Data | The page shows |
| --- | --- | --- |
| `npm run dev:empty-charts` | The 12 volumes with their dates as supplied, in February 2026 | "No Results" in every chart; everything else is filled |
| `npm run dev:empty` | `data/empty.json`: no volumes | Zeros, "No Results" and "No volumes in this account" |
| `npm run dev:error` | `data/malformed.json`: a volume whose size is text | An error with Retry in every area |

With `dev:error` the page first shows skeletons for about 7 seconds, while it retries by itself. The
server prints what is wrong with the file. Retry keeps failing, because the file stays malformed.

For the other states use the browser's developer tools on `npm run dev`:

- **Loading:** throttle the network, then reload the page.
- **A failed save, or a failure in one area:** open a volume, then set the network to Offline or block
  one request address, such as `*/review`.

## Tests and checks

| Command | Does |
| --- | --- |
| `npm test` | Runs all automated tests. Before the first run: `npx playwright install chromium` |
| `npm run test:api` | Only the tests of the API and of the page's helper functions |
| `npm run test:browser` | Builds the page, then runs only the browser tests |
| `npm run typecheck`, `npm run lint` | Static checks |

## What is done

The whole core assignment, and the follow-up task "Compare volumes". The follow-ups "Record a planned
action" and "Track changed utilization" are not built.

## Page and API on separate domains

Not needed to run the app locally. By default the page calls the API on its own address. To host them
apart, for example on `app.example.com` and `api.example.com`:

```sh
# the page: static files in dist/, for any file host. It must answer unknown addresses with index.html
VITE_API_URL=https://api.example.com npm run build

# the API alone. Only this origin may read it from a browser
PAGE_ORIGIN=https://app.example.com node src/server/index.ts --shift-dates
```

`VITE_API_URL` is written into the page when it is built, so each environment needs its own build.
Build again without it before `npm start`, and run the tests without it.

## How it is built

React and Vite for the page, Express for the API, TypeScript for both. Where to read more:

- `src/client/features/*/*.md`: what each feature does, the decisions behind it and its test scenarios
- `docs/app-patterns.md`: how loading, errors, crashes and saving work everywhere
- `docs/code-standards.md`: folders and code rules
- `CONTEXT.md`: the terms used
- `AGENTS.md`: instructions for coding agents
