# Volume Review

A page inside Datafy Fleet Manager where a storage analyst filters cloud volumes, inspects one, and
saves a review note. Nothing here changes anything in AWS. The data is 12 fictional volumes.

## Start

Needs Node 26 (`nvm use` picks it up from `.nvmrc`).

```sh
npm install
npm run dev
```

Open http://localhost:5173.

The sample data has fixed dates, but the charts count back from the current time. The server is
therefore started with `--shift-dates`, which moves every date by the same amount in memory, so that
the newest one is now. The data file never changes. About three hours after the start, the default
"Last 3 hours" charts are empty: restart the server.

To see the dates as supplied, with empty charts: `npm run build && node src/server/index.ts --serve-page`.

Reviews are kept in memory: they survive a page refresh, and restarting the server clears them.

## Other commands

| Command | Does |
| --- | --- |
| `npm run build && npm start` | Serves the built page and the API together on http://localhost:3001 |
| `npm test` | Runs all automated tests. Before the first run: `npx playwright install chromium` |
| `npm run typecheck`, `npm run lint` | Static checks |

`VOLUMES_FILE=<path> npm run dev` starts with another data file, for example one containing `[]` to
see an empty account.

## Page and API on separate domains

By default the page calls the API on its own address. To host them apart, for example on
`app.example.com` and `api.example.com`:

```sh
# the page: static files in dist/, for any file host. It must answer unknown addresses with index.html
VITE_API_URL=https://api.example.com npm run build

# the API alone. Only this origin may read it from a browser
PAGE_ORIGIN=https://app.example.com node src/server/index.ts --shift-dates
```

`VITE_API_URL` is written into the page when it is built, so each environment needs its own build.
Run the tests without it.

## How it is built

React and Vite for the page, Express for the API, TypeScript for both. `AGENTS.md` describes the
project for coding agents and links to the code standards and the behaviour every part of the page
shares.
