# Files in `public/` give 404 on staging

On `festio-staging` almost every file from `public/` answers 404 with Festio's "not found"
page (HTML), while the same files load on `npm run dev`. Found 2026-12-08 in the App
Hosting backend's logs (`gcloud logging read`, all 404s), then checked with `curl` against
`https://festio-staging--festio-staging.europe-west4.hosted.app`:

| Address                                   | Staging            | Local |
| ----------------------------------------- | ------------------ | ----- |
| `/festio-icon-monochrome.svg`             | 404 (the 404 page) | 200   |
| `/festio-icon-colour.svg`                 | 404                | 200   |
| `/festio-lockup.svg`                      | 404                | 200   |
| `/festio-lockup-alt.svg`                  | 404                | 200   |
| `/modular/cover/wildflower-fill-dark.svg` | 404                | 200   |
| `/favicon.ico` (`src/app/`)               | 200                | 200   |
| `/_next/static/…` (the build's CSS)       | 200                | 200   |

## What it breaks

- The Festio logo: `festio-lockup.svg` is drawn as a CSS mask (`LOCKUP`), so on staging
  the logo is an empty space (sign-in pages, top bars).
- The footer's icon (`SiteFooter`, `festio-icon-monochrome.svg`).
- Everything under `public/modular/cover/` and `public/modular/drawings/`, so modular
  invitations show without their art. Only the 6 sample photos in
  `public/modular/samples/` are served.

## The cause

1. App Hosting builds Next.js as `standalone`: a packed copy of the app holding only the
   files the server needs. Next finds those by tracing which files the code opens.
2. The dev-only route `src/app/api/dev/sample-photo/route.ts` writes into
   `public/modular/samples/` (`path.join(process.cwd(), "public", "modular", "samples")`).
   Tracing follows that path, so the packed copy gets a `public/` folder holding those 6
   photos (`.next/standalone/public/modular/samples/`).
3. App Hosting's adapter (`@apphosting/adapter-nextjs` 14.0.21, `copyResources` in
   `dist/utils.js`) then copies each top-level entry of the app into the packed copy, but
   **skips any that already exists there**. `public` already exists, so none of the rest of
   `public/` is copied.

Seen in a local standalone build (`NEXT_PRIVATE_STANDALONE=true`): its `public/` held only
`modular/samples/` (6 files of 26 under `public/modular/`). It started when the dev route
was added, not with the email-verification release.

Not the cause: the `next.config.ts` rewrite of file names to the 404 page (it runs after
the files, and the files simply aren't there), or `src/proxy.ts` (its matcher skips any
address with a dot).

## The fix

Never trace `public/` into the server's packed copy, for every route:

```ts
outputFileTracingExcludes: { "*": ["public/**/*"] },
```

`public/` is served on its own, so the server never needs its own copy; the adapter then
finds no `public/` and copies the whole folder. It covers the whole app, so a later file
that touches `public/` can't bring the bug back. The dev route keeps working on
`npm run dev`, where nothing is packed.

### Also: routes that are never live stay out of live builds

The dev route was only "dev only" by a check at request time (404 outside development);
Next still built and packed it, which is how it could cause this. Now each kind has its own
file ending, recognised only where it belongs (`pageExtensions` in `next.config.ts`):

- `route.dev.ts`: a route only on `npm run dev` (`api/dev/sample-photo`,
  `api/dev/template-draft`).
- `route.testing.ts`: a route only in the test builds (`FESTIO_DIST_DIR` set). The cost
  check's `db-count` isn't a dev tool, so it moved to `api/test/db-count`.

A live build lists no `api/` route at all.

## Not part of this

- `/dashboard/settings`, `/privacy`, `/billing` (`?_rsc=…`) 404 in the same logs: the
  account menu links to them (`ACCOUNT_LINKS`, `src/mock/dashboard.ts`), none built yet;
  Next prefetches the links. Expected until those pages exist.
- `/robots.txt` 404: there is none yet. Asked for by bots and browsers.

## Done when

- A local standalone build (`NEXT_PRIVATE_STANDALONE=true`, its own `FESTIO_DIST_DIR`)
  has no `public/` folder in `standalone/`.
- On staging, after a rollout, the files above answer 200 with their own content type, the
  logo shows, a modular invitation shows its cover art, and `/nothing.png` still gets the
  404 page. A page test can't catch this (it runs Next locally).
- `context/features/pending/database.md`'s deploy Action plan gets a line: after each
  rollout, request a few `public/` files on the backend and fail if any isn't 200.
