# Map — Other

Types, tokens, shared bits, art, Cloud Functions, CI, scripts and config. Part of `context/repo-map.md`.

## Other

- `src/types/` — `draft.ts` (`Draft`, `CreateStep`, `DraftDetails`: an event being made), `actions.ts` (`ActionResult`, every Server Action's return), `envelope.ts` (the envelope's colour roles), `invitation.ts` (incl. `TemplateModule`, a union of simple and modular), `modular.ts` (sections, palettes, pairs, modular templates), `dashboard.ts`, `print.ts`, `guests.ts` (the guest list's view shapes)
- `globals.css` tokens worth knowing: `--spacing-strip` (the editors' strip at the right edge, `EditorFrame`, and its skeleton), `--spacing-reply-peek` (a simple invitation's reply peeking at the foot below the invite breakpoint; the template page's floating bar sits above it).
- `src/mock/dashboard.ts` — the nav, account and footer keys only; `src/mock/inv-img/` — the print preview's placeholder front
- `src/components/icons.tsx` — app-wide icons
- `src/components/MissingPage.tsx` — a page that isn't there, in Festio's look: an invitation link that opens nothing, one no longer available, any other address. Drawn by `NoticeCard.tsx` (the logo over a small card with a title and a line), which the contact page uses too
- `art/` — Inkscape sources of the drawn art, outside `public/` so they're never served and outside Tailwind's scan: `covers/` (a cover's own, Wildflower's corners), `drawings/` (the drawings hosts pick, `src/modular/drawings/`) and `landing/` (the home page's pictures: the wolves, the cat, the monkeys, built by hand into `public/landing/`). Built into `public/modular/cover/` and `public/modular/drawings/` by `.claude/skills/cover/svg.py`
- `functions/` — the Cloud Functions, their own package (`npm ci --prefix functions` once). `src/index.ts` only wraps work in `src/db/writes/`: `nightlyCleanup`, 03:00 Bucharest time, `europe-west4`, runs `runCleanup` as its own account `festio-functions` (Firestore `datastore.user`, `firebaseauth.admin` to delete the logins of marked accounts, `storage.objectAdmin` on the bucket only). `npm run build:functions` type-checks it and bundles it with esbuild into `lib/` (git-ignored); `firebase deploy` builds it first. The Functions emulator loads it with `npm run emulators`, but a timed function never fires there: the tests call `runCleanup` directly. **`firebase-admin` is in both `package.json` files** (the root's for the app and tests, `functions/`'s for the deployed bundle): upgrade both together (`tests/lib/functions-deps.test.ts` fails if they differ).
- `.github/workflows/staging.yml` — CI, on pushes to `main` only: every check, then `festio-staging` gets the commit (rules, indexes, functions, rollout, smoke check).
- `scripts/look.mjs` — `npm run look`: measure or screenshot a page of the dev server (Playwright), `context/dev-tools/look.md`
- Config: `next.config.ts` (`X-Robots-Tag: noindex` on `/_next/image` and `api/photos`; no invite rewrite: the proxy routes invitations; one `afterFiles` rewrite sends a missing file name to the 404 page), `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`
