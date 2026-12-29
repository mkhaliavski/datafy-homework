# Code standards

## Folders

```
data/                 the sample data, and the files for the empty and the error state
e2e/                  browser tests
src/
  shared/             used by both sides
    models/             what things are: volume, review
    api/                what requests and answers look like: ranges, errors
  server/             index (starts it), createApp (the API), servePage, config
    routes/             which controller answers which address
    controllers/        check a request's input, call a service, send the answer
    services/           calculations on volumes; know nothing about HTTP
    repositories/       where volumes come from: the data file, then memory
    models/             what only the server holds: the complete volume
    middleware/         error answers, reading JSON bodies
    tests/              API tests and their data
  client/
    index.tsx         providers and routes
    styles.css        design tokens
    layout/           the frame around every page: sidebar, top bar, whole-app crash message
    pages/            compose features and hold what they share, such as the open volume
    features/         one folder per feature
    components/base/    know nothing about volumes
    components/domain/  know about volumes, shared by features
    dal/              data access layer: one DAL hook per request
    libs/             libraries we configure, and our own
      charts/           axis scales and labels
      dal/              query client and request(), which the DAL hooks use
      format/           numbers and dates
      i18n/             setup and en.json
      toasts/           showToast
```

A feature folder holds its spec, the component the page imports, `components/`, `hooks/` and
`consts.ts`. Create each only when there is something to put in it.

**Imports go one way:** pages, then features, then `components/domain`, then `components/base`.
Logic and library setup go in `libs`; anything that draws goes in `components`.
`layout` wraps the pages and may import only `components`. Anything may import `libs`, which imports
none of these.
Features never import each other. `client` and `server` never import each other; both may import
`shared`. No lint rule checks this.

On the server a request goes through routes, then a controller, which reads volumes from the repository
and passes them to a service. Services never import controllers or repositories.

In `client`, `@/` is `src/client` and `@shared/` is `src/shared`. Use them for anything outside the
file's own folder, and `./` inside it; never `../`. The server and `e2e` keep relative imports,
because Node runs them without a build and does not know these aliases.

## TypeScript

- Use `type`, not `interface` (ESLint checks it). The exception is a `.d.ts` file that extends a
  library's types.
- No `any` and no type casts. Parse unknown data with Zod instead.
- When data has a Zod schema, take its type from the schema with `z.infer`. Never write both by hand.
- `shared/` holds only what crosses the API. Derive a smaller answer from the shared volume details
  with `Pick` or `Omit`; the server's own model extends them.
- The server and `shared/` run without a build, so their imports name the `.ts` file.

## React

- Follow current best practices for the installed version. In particular, avoid an effect for
  anything that can be calculated while rendering or done in an event handler.
- Use React's own types, such as `PropsWithChildren` and `ComponentProps`, instead of writing them
  again. Write your own only to be stricter, such as `Badge`, which accepts only text.
- A component or hook file stays under 150 lines (ESLint checks it). Split a longer one by concept,
  into hooks or smaller components, never by line count. DAL hooks are exempt.
- A feature's constants live in its `consts.ts`. Values the server also uses are in `shared/`.
- Comments explain why, never what.

## Data

- A **DAL hook** wraps one TanStack Query request, lives in `dal/`, and calls `request()` with the
  query's abort `signal`. Nothing else fetches.
- Server data stays in TanStack Query. Never copy it into component state.
- There is no state manager. Each piece of state lives in the feature that uses it, or in the page
  when two features need it. Nothing is stored in the URL.

## Texts

- No English in React files. Every text, including labels for screen readers, comes from
  `libs/i18n/en.json`.
- Fixed server values, such as eligibility, are translated with the value as the key. An unknown
  value is shown as it arrives. Names, tags and notes are never translated.
- Errors are looked up by the `code` and `path` of `ApiError`. The server's `message` is never shown.

## Components

A component belongs in `components/` once two places use it; until then it stays in its feature. A
generic building block, such as a table or a drawer, goes in `components/base` from its first use.
Neither `base` nor `domain` fetches data. Use what exists before writing another:

| For | Use |
| --- | --- |
| Any button, including one that looks like a link | `Button` |
| Choosing one of a few options | `Select` |
| A short coloured label | `Badge`, or `EligibilityBadge` for eligibility |
| Amount with a unit | `ValueWithUnit` |
| Rows and columns | `Table` |
| Loading / failed or crashed / empty | `Skeleton` / `ErrorTile` / `EmptyMessage` |
| Explaining an icon | `Tooltip`. Charts have their own |
| The result of a mutation, successful or failed | `showToast` |
| Ticking one of several items | `Checkbox` |
| A side panel | `Drawer` |
| A window over the page | `Modal` |
| Asking before something is lost | `ConfirmDialog` |
| Charts over time | `UtilizationSection` |

Base UI provides behaviour and accessibility, lucide-react the icons. All styling is ours.

When a component's look depends on a prop, declare it with `tv()` from `tailwind-variants/lite` and
take the prop's type from `VariantProps`. Otherwise write plain classes. Components do not accept a
`className` to override their look (`Skeleton` takes one for its size only): a new look is a new
variant. Therefore nothing merges classes.

A control that only completes the design carries `data-decorative`. It is a real button that the
keyboard reaches and that does nothing.

## Design

- Only the tokens in `styles.css` exist; Tailwind's own colours, radii and shadows are removed. A new
  value needs a token named by its purpose.
- The page fits windows from 800 px wide. Below that it scrolls sideways.
- Volume data is never cut off. Long text wraps, mid-word if needed (`wrap-anywhere`). A table's cells
  and a `Badge` stay on one line instead: a table scrolls sideways, and a `Badge` needs a space that
  fits its text. Single-line controls end in an ellipsis (`truncate`).
- Keep the global `:focus-visible` outline on every control.
- Use `libs/format` for every number and date: at most one decimal, thousands separators, UTC dates
  such as "11 Feb 2026".
- Layers: drawer `z-10`, dialogs `z-20`, popups and toasts `z-30`.
