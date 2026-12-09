# Current Feature: Account deletion

## Status

Completed

## Goals

- A host can delete their own account (GDPR): the `users` card, the Firebase Auth login, and every event of theirs with everything inside it (invitation, replies, guest list, seating, counters) and its Storage folder `events/<id>/`
- Payment cards stay, for the books
- Deleting the account ends every session: `auth.revokeRefreshTokens(uid)`, so a copied session cookie (valid up to 14 days) stops working, not only this browser's
- The host confirms it as a step that can't be undone (likely `confirmIdentity`, `src/lib/reauth.ts`, checked on the server with `freshSignIn`), with a clear warning of what goes
- Reuses 8a's "delete an event with everything in it" (`deleteEventData`, `src/db/writes/delete-event.ts`); safe to run again if it stops halfway, like the nightly job

## Notes

- Spec: `context/features/pending/database.md` → "GDPR cleanup" → "Deleting an account", and Order step 8b.
- **Decided:**
  - A Settings page at `/dashboard/settings` (the account menu already links there). Laid out like Event settings (`details/page.tsx`: `CONTENT_WIDTH.form`, settings cards), but its header is Home's: today's date where the event name goes (`EventPageBar` with the date label), the title "Account settings". For now it holds only the account deletion.
  - The event cards go too, leftovers included (the spec: the leftover "stays until the account is deleted").
  - Confirming: like Event settings' Delete now (`DangerZone`, `DeleteRecordForm`, `ConfirmPassword`). A "Delete account" card with one row, "Delete everything": what goes (the account, every event with invitations, replies, guest lists, seating, uploaded images), that payment records stay, that it can't be undone. Its button opens the password (or Google) form, with a red "Delete my account"; the step back is "Keep my account". No typed word, no tick box. After: signed out, the landing page, a toast "Your account was deleted."
  - Active events block it: while the host has an event that is neither past (on its own clock, `isPast`) nor cancelled, the account can't be deleted. The row says why and names those events (cancel each first, or wait until it has passed); "Delete account" stays off. Checked on the server too, not only in the page. Every such event counts: Hidden ones, free ones, drafts never shared. Why: so a host never loses an invitation they made, or a package they paid for, by deleting the account.
  - Links: each event's link stays blocked for the year, as for any deleted event (`deleteEventData` already blocks it). Nobody can take it back early, as the leftover that let "the same host" do so is gone.
  - Order, with a safety net: (1) check the fresh sign-in and no active events; (2) mark the `users` card as being deleted; (3) `revokeRefreshTokens`; (4) each event: `deleteEventData`, then its card (leftover too); (5) the login; (6) the `users` card, last, as it carries the mark. Every step safe to run again. The nightly job also finishes every account still marked (one more query a night; `festio-functions` needs a role to delete logins, on staging and prod alike). If it stops halfway the host lands on sign-in with a message. A marked account never gets a session again: signing in (before step 5, while the login still exists) finishes the deletion instead, with no active-events check, and lands on the home page's "Your account was deleted"; after step 5 the job finishes it. So a half-deleted account can't make a new event or save anything. Why: no half-deleted account is ever left behind (GDPR).
  - Payment cards stay untouched, `hostId` included (it points to nothing once the account is gone). Payments will go through a Merchant of Record (Lemon Squeezy or similar): it issues the invoices and keeps the buyer's name, address and email under its own legal duty, so Festio's card never holds them; the order number finds the sale. For the payments feature, not this one: the privacy notice names the service and says it keeps its own records.
- Riding along too: the outlined warning button now matches the small one (`WARN_OUTLINE` in `src/components/dashboard/styles.ts`, used by both `BTN_WARN_OUTLINE` and `SMALL_BTN_WARN`).
- **Tests:** the test guards' extra rule applies (confirmed): a separate agent writes the deletion's tests from the spec alone, before the code exists (`.claude/skills/feature/rules.md`).
- Plan: `context/plans/account-deletion.md`
- Simplify: ran 2026-12-09
- Later, maybe (not this feature): a "Log out of all devices" button in Settings, doing the same revoke.
- Built in 8a and reusable: `deleteEventData(eventId, now)` (parts, uploads, then the strip, then a second sweep for late saves), `deleteOwnEventData` (the host's check), `readOwnEvent`, the `functions/` setup if any part needs to run server-side outside a request.
- Riding along, uncommitted, into this feature's commit: 8a's close-out (history line, this file's reset), `database.md` step 8a marked Done and step 12's role list corrected, and the workflow comment's functions roles corrected in `.github/workflows/staging.yml` (Service Account User on `…-compute` and on `<project>@appspot.gserviceaccount.com`).
