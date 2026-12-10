# Current Feature: Simplify follow-ups (Event settings errors, noindex header, template helper)

## Status

Completed

## Goals

- **Event settings never saves with an error showing:** Save stays shut while the link or the password shows an error (`slugError`, `passwordError` join `canSave` in `useEventForm.ts`). An empty or spaces-only link shows "too short"; Protected with an empty password shows an error asking for one. Expected guests already works
- **`noindex` as a real header:** every response on an invitation subdomain (the invitation, its 404, the password screen, the cancelled notice) carries `X-Robots-Tag: noindex, nofollow`; the page's `robots` meta tag stays
- **One helper for "event → template → 404":** the guest invitation page, the host invitation page and the print page share `loadEventTemplate(event, load)` (or similar), starting from the event; the guest and print pages keep loading simple templates only, the host page both. No change in behaviour or looks

## Notes

- Fix file: `context/fixes/pending/simplify-follow-ups.md` (items 1–3). The old "warning only after the first reply" item was already fixed (`shared` follows visibility).
- Decided: the spec's "`noindex` headers" means a real HTTP header (`context/project-overview.md`, Security).
- Tests: the header gets a page test (`tests/app/`, `page` returns headers), written first. The Save button is UI: checked in the browser. The helper is a pure refactor: `npm test`, `npm run build`, `npm run test:app` pass unchanged.
- Modular phase 3 will touch the template loading again (guest and print pages load simple templates only); keep the helper easy to widen.
- Browser checks afterwards: `/dashboard/events/1/details` (link empty, too short, taken; Protected with no password; expected guests), an invitation, an unknown link, `/invitations/<id>`, `/prints/<id>`.
- Simplify: ran 2026-12-10
- Riding along, uncommitted, into this fix's commit: the photos close-out (history line), `database.md` step 9 marked Done, and `simplify-follow-ups.md` brought up to date.
