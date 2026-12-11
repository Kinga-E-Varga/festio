# Email links open Firebase's page, not ours

Festio's emails (confirm your email, reset the password) should open Festio's own page,
`/auth/action`, set as the project's **custom action URL**. On `festio-staging` that
setting can't be saved: the console's Save says "an error occurred", and the Admin API
(`PATCH identitytoolkit.googleapis.com/admin/v2/projects/festio-staging/config`,
`updateMask=notification.sendEmail.callbackUri`) answers
`400 EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED`. The message text can't be edited either; the
sender name and subject can. Found 2026-12-08, checking the email-verification release.

So the links still open Firebase's default page,
`festio-staging.firebaseapp.com/__/auth/action`. It works: it confirms (or resets) on a
press ("Complete verification"), so mail scanners can't use the code up. But:

- it's in Firebase's look, not Festio's, in its own wording;
- nothing leads back to Festio afterwards;
- the dashboard banner ("Check your inbox…") stays until the host presses "I've confirmed
  it", or until a save that leaves Hidden asks Firebase.

Our page itself is proven on staging: the code from a real email, opened by hand on
`…hosted.app/auth/action?mode=verifyEmail&oobCode=…`, confirmed the email.

## The fix

1. **A Continue link back to Festio.** Pass `actionCodeSettings` with a `url` when
   sending (`src/lib/email-actions.ts`: `sendVerificationTo`, `sendReset`). Firebase's
   page then shows a Continue button to that address after its own step. The address's
   domain must be an authorized domain (the backend's is). Build it from the browser's own
   origin, so it works on the emulator, staging and prod alike.
   - Confirm email → the dashboard, with a mark (e.g. `?emailCheck=1`).
   - Reset password → the sign-in page.
2. **The dashboard checks once on that mark.** On arrival with the mark, call
   `confirmEmail` once (it asks Firebase and sets the `users` card's `emailVerified`),
   take the mark off the address, and on a yes show the same "Email confirmed" toast
   (`EmailConfirmedToast`, `VerifyEmail.tsx`) and let the page refresh so the banner goes.
   Signed out on that device: the dashboard sends them to sign-in as usual; the banner
   goes on their next "I've confirmed it" or the next check.
3. **Keep `/auth/action`.** It stays ready for when the setting is allowed; once the
   custom action URL points to it, Firebase drops its own page and the Continue link is
   unused (our page already goes to the dashboard itself).

## Why it's blocked (2026-12-08)

Firebase blocks template and action URL changes on purpose, for every project, against
abuse; support sets the action URL by hand on request, usually within a day. Not tied to
the plan (Spark and Blaze both get the error). From a Reddit thread (r/Firebase, "An error
occurred updating action URL"), support's own words quoted there: "due to a temporary
business decision template updates are restricted to prevent abuse", and later "I am
happy to assist you by manually performing this update on your behalf". The form one
commenter used: https://firebase.google.com/support/troubleshooter/ai_studio.

**Decided (2026-12-08):** ask support once, for both projects, when `festio-prod` exists
(`context/features/pending/production.md`). Until then staging keeps Firebase's page. If support sets it,
our page takes over and steps 1–2 above aren't needed; build them only if support refuses
or takes too long.

## Asking Firebase support

Firebase's own support, not Google Cloud's (the AI Studio form linked in the thread is
for AI Studio).

1. Open https://firebase.google.com/support and choose **Contact support** (Firebase
   asks a few questions first, its troubleshooter; the exact steps may differ).
2. Pick the **Authentication** product and the **email templates / action URL** kind of
   problem when asked; at the end, choose to contact a person.
3. Sign in with the Google account that owns both projects, paste the message below and
   send. If the form says the plan isn't eligible for support, try the other project's
   page or reply here: in the thread, people on both Spark and Blaze got through.
4. When they confirm: send a confirm-your-email email on each project and check its link
   opens `/auth/action` (staging: the backend's address; prod: `festio.eu`).

Before sending: `festio.eu` must be an **authorized domain** on `festio-prod`
(Authentication → Settings), and the prod address below the one actually serving
`/auth/action`.

The message:

> **Projects:** `festio-staging` and `festio-prod`
>
> **Request:** please set the custom action URL for Authentication email templates
> (email address verification and password reset) on both projects:
>
> - `festio-staging`: `https://festio-staging--festio-staging.europe-west4.hosted.app/auth/action`
> - `festio-prod`: `https://festio.eu/auth/action`
>
> **Why:** our app has its own action handler page at these addresses (authorized
> domains on each project). It handles `verifyEmail` and `resetPassword` with the Firebase
> JS SDK (`applyActionCode`, `confirmPasswordReset`), in our app's look and the user's
> language, and confirms only on a button press so email scanners can't use the code up.
> The console's save fails, and the Admin API returns `EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED`.
>
> You may forward this request to the engineering team. Thank you.

## Also

- **The same request for `festio-prod`** when it's set up. If support won't set it there, the spec's fallback is
  Festio sending these emails itself (`generateEmailVerificationLink` /
  `generatePasswordResetLink` with our link, through an email provider), best done with
  the other emails (contact page).
- Update `src/lib/email-actions.ts`'s comment, which says the links open `/auth/action`.

## Done when

On staging: sign up → the email → Firebase's page → Complete verification → Continue →
the dashboard, "Email confirmed", no banner. Forgot password → the email → a new password
on Firebase's page → Continue → sign-in, and the new password works. The emulator flow
(the printed link, or `/auth/action` by hand) still works.
