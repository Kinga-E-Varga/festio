# Current Feature: Login check's cost

## Status

Completed

## Goals

From `context/features/pending/database.md`, Do later item 8. On `festio-staging`,
`verifySessionCookie(…, true)` in `loadHostId` (`src/db/reads/session.ts`) took a median
161 ms per host page (329 cold): the `true` (revocation check) asks Firebase Auth over the
network every time. Decided: **check revocation only where it matters, not on page views.**

- **Page views check the cookie locally** (`verifySessionCookie(value)`, no revocation
  check): signature, expiry, Firebase's. `loadHostId` / `requireHostId` as the pages use them.
- **Everything that changes data or hands out access checks revocation too**, once per
  request:
  - every host save (`hostSave` in `src/actions/host-save.ts`), so cancel and delete
    now too (`freshSignIn` also checks its ID token with revocation);
  - `markRepliesSeen` (`src/actions/host.ts`);
  - guests' personal data: the guest list page and `loadLatestReplies` (the side panel);
  - the sign-in page (`AuthPage`): else a revoked session's save bounces between sign-in
    and the dashboard;
  - `firebaseToken` (`src/actions/auth.ts`): it gives the browser live Firestore access.
    Once per tab, after the page has drawn, so it doesn't slow page views.
- A revoked or disabled session: pages may still show for up to the cookie's life (14 days
  at most), but nothing saves, and no new Firebase token is made. Signed out on the first
  action.
- **Cost report** (`src/db/count.ts`, `authChecks`): count only checks that ask Firebase
  (with revocation), so the report shows network calls. Pages drop to 0, the guest list and
  the panel stay at 1. The footer notes each host save's own check (1 per save) isn't counted.
  Accept the new baseline with `COST_UPDATE=1 npm run cost` if only `authChecks` moves.

## Notes

- Branch: `chore/login-check-cost`, from `develop`.
- Today nothing calls `revokeRefreshTokens`; account deletion (step 8) will, plus maybe a
  "Log out of all devices" later. Disabling a user in the console also counts as revoked.
- Tests (written first, expected values by hand): `tests/writes/db-count.test.ts` — a
  session check without revocation is not counted, one with it is.
- At `/feature complete`: mark item 8 `Done (<commit message>)` in `database.md`.
- Not here: email verification (`context/fixes/pending/email-verification.md`).
- Simplify: ran 2026-12-07
