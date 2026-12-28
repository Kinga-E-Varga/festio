# Map — Auth and Server Actions

Signing in, and every Server Action. Part of `context/repo-map.md`.

## Auth — `src/components/auth/`, `src/actions/auth.ts`, `src/lib/reauth.ts`

- `AuthPage.tsx` — the sign-in and sign-up pages' card, in `AuthShell.tsx` (the logo over one card; `AuthTitle`; `Field`, a form field of the auth cards). `TermsBox.tsx` — a Terms tick and its words (sign-up, a new Google account's step, Checkout). `AuthForm.tsx` — email + password and Google, the Terms step for a new Google account, Forgot password? (`ForgotPassword.tsx`); on sign-in, `?deleteUnfinished` (`DELETE_UNFINISHED_PARAM`) shows that an account deletion stopped halfway. `AuthAction.tsx` — `/auth/action`'s card: confirm the email on a press, or a new password; `ExpiredCard` for a link that can't be used.
- `src/lib/auth-problems.ts` — Firebase's errors as the host's problem (`problemOf`), `EMAIL_PATTERN`. `src/lib/email-actions.ts` — the emails sent from the browser (confirm, reset); `email-resend.ts` — the signed-in host's resend (signs the tab in, loads Firestore). `src/actions/email.ts` — `confirmEmail` (asks Firebase, sets the `users` card's `emailVerified`).
- `src/actions/auth.ts` — `startSession` (ID token → `users` card if new → `__session` cookie), `signOut`.
- The browser signs in through `src/lib/firebase-client.ts` (auth only; Firestore for live updates is `firebase-live.ts`), in memory only; the cookie keeps the host signed in.
- `src/lib/reauth.ts` — `confirmIdentity(login)`: asks for the password (or Google's popup) before a step that can't be undone, returns a fresh ID token. The server checks it with `freshSignIn`.

## Server Actions — `src/actions/`

Host actions go through `host-save.ts` (`hostSave`: signed in, within the account's saves this hour (`countHostSave`; `limit: "sent"` for a sent tick, `false` for `checkSlug`, a lookup), the card's schema, the save, refusal, refresh) and return `ActionResult`; ownership is checked by `ownEvent` inside the write's transaction. The saves themselves are in `src/db/writes/`.

- `event.ts` — `saveEventSettings`, `savePrintSettings`, `saveConcertina` (the Signature printable's), `freezeEvent`, `reopenEvent`, `deleteEventNow` (the guest data), `deleteEventWhole` (the whole event).
- `slug.ts` — `checkSlug` (is the link free; `eventId` null for an event not made yet, then no own link to ignore and `year` for the suggestions).
- `new-event.ts` — `createEvent` (Checkout: the event's card, its link and the free-event mark, in `writeNewEvent`; the browser then uploads photos and saves the invitation).
- `invitation.ts` — `saveInvitation` (simple and modular).
- `guests.ts` — `saveGuestChanges` (the replies), `saveGuestListOn` (the pre-loaded names), `markNameSent` (one name ticked sent, counted apart from saves).
- `host.ts` — `markRepliesSeen` (sets `lastVisit`), `loadLatestReplies` (the side panel's latest replies, when it opens).
- `auth.ts` — see Auth.
- `email.ts` — `confirmEmail`, see Auth.
- `account.ts` — `deleteAccount` (a fresh sign-in, then `deleteOwnAccount`; ends the session; `unfinished` when it stopped halfway).
- `guest.ts` — the guest's own, no sign-in: `unlockInvitation` (a Protected password → the `unlock-<slug>` cookie), `sendReply` (the reply, checked in `writeGuestReply`).
