# Current Feature: Email verification and password reset

## Status

Completed

## Goals

From `context/fixes/email-verification.md`. Festio never verifies a password host's email.
Firebase trusts Google for an email address, so a later "Continue with Google" on the same
unverified email removes the password (same uid), and the next password sign-in fails as
"wrong email or password" with no hint. Confirmed on `festio-staging` (2026-11-27). With a
verified email, Firebase links Google and keeps the password. Verifying also proves the host
owns the address Festio's emails (and the DPA) go to.

- **Sign-up sends a verification email.** Right after a password sign-up
  (`sendEmailVerification`), in the host's app language (`auth.languageCode`). Firebase
  sends it (decided 2026-12-07), set up per project in the console (Authentication →
  Templates): sender name "Festio"; from `firebaseapp.com` on staging, `noreply@festio.eu`
  (DNS records) at `festio-prod`. Our own short wording, e.g. subject "Confirm your email
  for Festio", text "Hi, confirm your email so you can share your invitations and pay for
  your events: [link]. If you didn't sign up for Festio, ignore this email." In RO and HU
  too if the console allows per-language text; if it takes only one language, keep
  Firebase's translated default instead. Check in the console together when setting it up.
  Not through our own email provider for now.
- **Google sign-ups need nothing.** Google's emails count as verified already.
- **A reminder until verified.** The dashboard shows a banner, "Check your inbox to confirm
  your email", with a **Resend** button. It goes away once the email is verified.
- **Resend is limited.** Firebase already rate-limits it; the button waits a minute between
  sends and says when it sent.
- **Clicking the link opens Festio's own page, `festio.eu/auth/action`** (decided 2026-12-07; it
  serves both verify and reset, keeps `/account` free for settings later), in
  the app's look and the host's language. A "Confirm my email" button (not on load: email
  scanners prefetch links and would use up the code) calls `applyActionCode`; it then says
  so and goes to the dashboard (or sign-in if signed out). Not a reserved slug: it's a path
  on the base domain, invitations are subdomains.
  - **How:** Firebase console → Authentication → Templates → pencil → **Customize action
    URL** (one setting per project, every email type). The link then carries
    `?mode=verifyEmail&oobCode=…&lang=…`; the page's domain must be an authorized domain. A
    `url` (continueUrl) in `sendEmailVerification` does **not** replace Firebase's page, only
    adds a Continue button on it.
  - **Emulator:** its printed link always goes to its own `/emulator/action` page. Test by
    opening `/auth/action?mode=verifyEmail&oobCode=…` with the code from it; page tests fetch the
    code from the emulator's oobCodes endpoint.
  - **Fallback** if the console setting fails: Festio sends the email itself
    (`generateEmailVerificationLink`, our link with its `oobCode`), through an email
    provider.
- **The server sees the new state, pages stay fast** (decided 2026-12-07). A flag on the
  host's `users` card, `emailVerified: true` (optional, missing = not yet): the dashboard
  already reads that card on every page, so the banner costs nothing. The live value is a
  Firebase call (~160 ms); the cookie's `email_verified` is not used (only the browser can
  renew a session cookie).
  - **The banner reads the card flag.**
  - **The block** (leaving Hidden, paying) **reads the live value** from the Auth user, on
    that save only, so the flag can never let an unverified host through. Live verified,
    flag missing: the flag is set (one write, once).
  - **The verify page sets the flag** when the host is signed in on that device.
  - **Another device** (email opened on the phone, dashboard on the laptop): the banner has
    an "I've confirmed it" link beside Resend; it checks Firebase once and sets the flag.
  - **A Google sign-up** gets the flag when its card is made (Google's email is verified).
  - A data-shape change to `users` (agreed 2026-12-07); the seed host's card gets it.
- **A verified email is needed for paying and for leaving Hidden** (Public or Protected),
  nothing else (decided 2026-12-07). There an unverified host sees a short note, "Confirm
  your email to share your invitation", with Resend. Cancel and delete now already ask for
  the password again; creating, editing, the guest list and print stay open, so hosts can
  build freely. Why: the receipt goes to that email; leaving Hidden is when guests can send
  their data (the host is their controller), and it stops throwaway accounts publishing on a
  `festio.eu` subdomain.
- **"Forgot password?"** (decided 2026-12-07: in this feature). A link on the sign-in form
  asks for the email and sends the reset (`sendPasswordResetEmail`); it always answers "If
  an account exists, we've sent a link", never whether the email is registered. The same
  Festio page handles `mode=resetPassword`: a new password field, saved with
  `confirmPasswordReset`, then on to sign-in. Firebase's reset template gets our wording in
  the same console visit as the verification one. Why: a host who forgot the password, or
  whose password Google removed, has no way back today except Google.
- **Works on the emulator.** It doesn't send email; it prints the link in its log and the
  Emulator UI. The verify page must work with that link too.
- **Check on `festio-staging`:** a verified password account, then "Continue with Google":
  Google linked, the password kept (`database.md` → Do later, item 9).

## Notes

- Not in scope: changing the email address; existing accounts (no real users yet: test
  accounts are recreated, nothing to migrate).
- At `/feature complete`: mark item 9 in `database.md` done.
- Plan: `context/plans/email-verification-and-password-reset.md`
- Simplify: ran 2026-12-08

## Open — ask, don't assume

None: all settled 2026-12-07.
