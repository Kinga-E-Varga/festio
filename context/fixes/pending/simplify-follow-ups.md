# Fix: Simplify Follow-ups

What is still open from the simplify run (`context/reviews/2026-09-29.md`): one cleanup and two bugs from the review's "Possible bugs" report.

## Status

Not Started

## Goals

## Cleanups

### 1. One helper for "event → template → 404"

- The guest invitation page, the host invitation page and the print page each repeat "find the event, check it has a template, load the template, else 404"
- Add a small `loadEventTemplate(event)` (in `src/templates/index.ts` or `src/lib/invitation.ts`) that returns the loaded template or `null`, and use it in all three
- The lookups differ, so the helper starts from the event, not the id. The guest and print pages load only simple templates (`loadSimpleTemplate`), the host invitation page both (`loadTemplate`)

## Bugs

### 2. The event editor saves even when a field shows an error

- `canSave` (`useEventForm.ts`, about line 284) checks "something changed", the title, expected guests and a closing time in the past, but not `slugError` or `passwordError`: a host can press Save with a too-short, too-long, reserved or taken link, or a password that breaks the pattern. The server's schema refuses them, so nothing wrong is stored, but the host gets a failed save instead of a shut Save button
- An empty (or spaces-only) link shows no error; Protected with an empty password shows no error (the server refuses it: `needsPassword`, `src/db/schemas/event.ts`)
- Save only when there is no slug or password error. Treat an empty link as too short. Protected requires a password
- Expected guests is done: `expectedError` already keeps Save shut

### 3. noindex is a meta tag, not a header

- **Ask first:** does the spec mean a real HTTP header?
- The guest page sets only the `robots` meta tag, so responses without it — like the 404 for an unknown link — carry nothing. `next.config.ts` has no `headers()`
- If yes: add `X-Robots-Tag: noindex, nofollow` for guest-link paths in `next.config.ts`, and keep the meta tag

## Notes

- Goal 1 must not change behaviour or looks
- Pages to check afterwards: `/dashboard/events/1/details` (link, password, expected guests), `/maria-andrei`, an unknown link, `/invitations/maria-andrei`, `/prints/1`
- Optional, only if there's time: split `guest-list/GuestTable.tsx` (~580 lines) into category, group thread and duplicate card files
- Left out on purpose (the run's reasons hold): a shared timer hook for `Toast` / `CopyButton`, a shared "Discard / Keep editing" prompt, a shared root-layout frame, the print page's own palette, un-exporting the few exports used only in their own file, and reformatting mixed quote/semicolon styles
