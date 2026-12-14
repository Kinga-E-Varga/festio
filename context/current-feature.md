# Current Feature: Actions on host pages render the page too

## Status

Completed

## Goals

From `context/fixes/pending/action-page-render.md`.

- **Find out if it holds for every host action**, not only `loadLatestReplies` (the side
  panel's latest replies): does each Server Action on a host page also pay for a fresh
  render of that page (its reads and session check)?
- **Find out why:** whether next-intl's rewrite (`/dashboard` → `/en/dashboard` inside the
  server) causes it on its own, or the action asks for it (e.g. `revalidatePath`,
  `refresh`, a cookie set).
- **Fix it so an action's answer carries only its own data**, where it doesn't need the
  page refreshed. Actions that must refresh the page after a save keep doing so.
- `npm run cost`: "panel: latest replies" back to its own reads (53 reads, 1 session
  check, from 67 and 2); accept the lower baseline (`COST_UPDATE=1`).

## Notes

- Found while building subdomain links: the test app now starts on `localhost` (as in
  prod), not `127.0.0.1`; the hop that hid it is gone. The baseline was accepted at the
  higher number, so `npm run cost` won't flag it today.
- An investigation first (`superpowers:systematic-debugging`): measure, find the cause,
  then decide the fix. Report findings before changing code.
- Next.js 16: read the Server Actions guide
  (`node_modules/next/dist/docs/01-app/02-guides/server-actions.md`) before changing how
  actions answer.
- Host actions go through `hostSave` (`src/actions/host-save.ts`), which refreshes; the
  read-only ones (`loadLatestReplies`, `checkSlug`) shouldn't need to.
- Touches `src/actions/` and maybe `src/proxy.ts` / `src/i18n/` (a risky path at complete):
  `npm test`, `npm run build`, `npm run test:app` and `npm run cost` before committing.
- Simplify: ran 2026-12-14
- **Outcome:** the cause is next-intl's `NEXT_LOCALE` cookie set by the proxy, not the
  rewrite; a real browser already holds it, so prod rarely pays. Decided: fix the test
  helper `action()` to send it, no app change. Findings in `context/fixes/action-page-render.md`.
