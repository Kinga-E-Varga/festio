# Current Feature: Event making

## Status

Completed

## Goals

From `context/features/event-making.md`, reshaped in discussion (2026-12-14).

How a visitor goes from "just looking" to a real, saved event, **without signing up first**.

### The "Create your event" page (e.g. `/create`)

- Looks like the other public pages: big serif title, maybe one line under it (see if
  needed). No sign-in needed to open it. It shows **one draft**; the cart opens drafts here.
- **All 5 steps in a column, accordion-like:** done steps fold to one line with their answer
  and a **Change** link; the active step is open with its fields and **Continue**; later
  steps are greyed, with a short line on what comes there.
- **No step strip anywhere** — this page is the guide.

### The steps

1. **Date & language** — the event's date (after today) and the invitation's language (the
   site's to start with): the invitation shows both, so they come before the editor. The
   draft is made here. Continue opens step 2 on the page (decided 2026-12-15): Choose an invitation, or the template already picked with Edit invitation.
   (No occasion: removed 2026-12-14, see Notes.)
2. **Invitation** — template page → **Use this template** → the editor, showing the real
   date; the editor's Save becomes **Continue** (decided 2026-12-15) and returns to the page; its Quit is **Back**, to the gallery. Folded: a
   small preview, the template's name, Card or Website, the package, its price and 3–4
   lines on what it includes; **Edit invitation**, **Choose another**.
3. **Name, link & guests** — signed out: sign in / sign up first, inside the step (the link check needs
   an account). Then name (empty, an example as hint), link (existing free check, the full
   address shown live), guests invited (hint: can be raised later). No visibility: a new
   event starts **Hidden**.
4. **Checkout** — an unconfirmed email waits here first ("check your inbox", resend, "I've
   confirmed it"). Then the order summary (invitation, package, price), a tick to accept
   the Terms, **Pay** → the provider's checkout and back. For now Pay leads to a "coming
   soon" placeholder. Free: the same summary with "This uses your free event for [year].
   Your next free one comes on [date]." and a confirm, so nobody loses it to a test run.
   **This is when the event is written to the database.**
5. **Finish setup** — not on the page: after pay / free confirm the host goes straight to
   the event's **Overview**, with a one-time "Your event is ready" note and setup to-dos
   while the event is Hidden (visibility — the existing Hidden to-do —, guest list, when
   replies close). The page's step 5 row only shows it's coming.

### Ways in — both start at step 1

- **The template page** (`/templates/[id]`) shows the invitation as guests see it (envelope
  included), **not the editor**, with a floating **Use this template** button.
- **Path A — Create event** (dashboard's New event, Home's create card) → `/create`, step 1
  empty → Continue → step 2's Choose an invitation → the gallery → template page → Use this
  template → the editor.
- **Path B — template first** (gallery or a template link) → template page → Use this
  template → `/create`, step 1 → Continue → step 2 (the template, Edit invitation) → the editor.
- One unfinished event at a time: Create event and Use this template open it, no question
  asked (see Notes, 2026-12-15). Events in the cart are opened from the cart.

### Modular templates

- Picking one copies its choices into the event: the template id it started from, palette
  id, font-pair id, the ordered sections with variant ids, and the content. Later template
  changes never reach existing events.

## Notes

- Why the details (name, link, guests) come after the invitation: every field before it is
  a place where people give up, and the link check needs sign-in. The date is the
  exception: the invitation shows it (it is the event's, not the invitation's).
- **Never renamed:** template, section, variant, palette and font-pair ids. A template is
  never deleted while an event uses it. A variant change must never remove a field hosts
  have filled in.
- Partly built: a modular event stores its template id and its own invitation card
  (`invitation/content`); before its first save the editor starts from the template.
- Paying itself (provider, prices): `context/features/pending/payments.md` — still waiting
  for the Merchant of Record.
- **Decided (2026-12-14):** nothing goes to the database (or photos to Storage) until the
  event is paid for, or is the Free one. Payments aren't built yet: Save on a paid template
  leads to a "coming soon" placeholder for now.
- **Decided (2026-12-14):** every account gets 1 free event a year.
  - The year starts on 1 January (calendar year), counted by when the event is saved, on one
    clock for every account (`FREE_EVENT_ZONE`, Bucharest — decided 2026-12-14, so switching an
    event's zone can't earn extra free events). Reset day and zone live in `src/lib/config.ts`.
  - Deleting or cancelling the free event doesn't give it back.
  - A second Free event that year: the host is told they've already used this year's free
    event and it comes back on [the next reset date, worked out from config].
- **Decided (2026-12-14): drafts** live on the device (IndexedDB, photos included; ask the
  browser for persistent storage), never on the server, so they cost nothing.
  - Several drafts at once; they show in the cart (`src/components/dashboard/CartList.tsx`,
    a placeholder until now) and stay until the host removes them there.
  - Opening a draft from the cart doesn't ask "continue or new".
  - Known limits, not promised in the UI: drafts stay on one browser; Safari may clear
    them after ~7 days without a visit.
- **Decided (2026-12-14): a confirmed email is needed for anything saved to the database**
  (event, invitation, photos), Free included, checked on the server, not only in the
  browser. The draft waits on the device while they click the email link.
- Step 1 (occasion & date) in front of the editor replaces the spec's "no forms before the
  editor"; both stay changeable in Event settings (the date until the event day).
- Plan: `context/plans/event-making.md`
- **Decided (2026-12-14):** the `users` card gains `freeEventAt` (when the last free event was
  saved); no other card changes.
- **State (2026-12-14):** all 11 plan tasks built, reviewed and **staged** on
  `feature/event-making` (not committed). lint, `npm test`, build, `npm run test:app` and
  `npm run cost` (new entries accepted) pass. Not yet checked in a browser — UI fixes next,
  then `/feature complete`.
- **Decided (2026-12-14): the cart is a real cart.** It shows only drafts whose Details are
  done (ready to buy). Each row: name, occasion and date, package and price; then the total and one
  **Checkout** for everything in it (one Checkout page, Create's Checkout parts reused; any
  paid event → "coming soon" until payments exist). The cart icon's count is the ready ones.
- **Decided (2026-12-14): one Free event per checkout.** A free template stays free to pick;
  only the free _event_ is limited. In the cart, the event on a free template that reached
  it first is Free (while this year's free event is unused); every other one on a free
  template is **Standard, 100 RON**, worked out live (removing the Free one frees the next).
  Details' Continue shows a notice, never a block: "You already have a Free event in your
  cart, so this one will be Standard: 100 RON" (or the year's free event is used).
- **Built (2026-12-14), not yet seen in a browser:** Create's step 4 is now **In your cart**
  (package, price, the notice, Go to checkout / Create another event); the one checkout is
  `/checkout`. For payments: the server still makes only the Free event (`writeNewEvent`);
  when paying arrives it must price a checkout by the same rule (`cartPackages`), not by the
  template's package alone.
- **Decided (2026-12-14): no occasion on events.** Nothing depended on it; the gallery's own
  Event filter (templates' `eventTypes`) stays. Removed from the event card, Event settings,
  drafts and Create. Events already saved keep a stray `kind` field: harmless, the schema
  drops it on read. Step 1 asks the invitation's language instead (it shapes the
  invitation); step 3 is named "Name, link & guests" so it doesn't read as a second
  "details".
- **Template page (2026-12-14):** its own dark bar — back arrow (+ "Back" from `lg`), the
  name centred, Desktop / Mobile icons, gold Use this template; the invitation in an iframe
  (`?frame`), a phone drawn around it in Mobile.
- **Decided (2026-12-15): one unfinished event at a time.** Until its name, link and guests are
  done, Create event and Use this template open it (no "continue or new" question; the list is
  gone). Once in the cart it is edited or removed there, and Create event starts a new one.
  Older unfinished drafts are removed when Create loads.
- **Decided (2026-12-15): a draft moving to another template keeps what the host changed.**
  Use this template on a draft opens the editor on the new template: Website to Website keeps
  every changed word and photo (`applyTemplate`), Card to Card the changed words of matching
  fields (`ownValues`), always the envelope switch and the reply questions; the rest is the new
  template's samples and design. The draft moves only with the editor's first write; leaving
  without an edit or Continue leaves it on the old one. Only what the invitation shows
  is uploaded at Checkout.
- **Decided (2026-12-15): step 2 explains packages before a template is picked.** "The
  invitation you pick sets your event's package.", what every package includes (reply
  questions and guest list, the printable), then Free, Standard and Custom as three cards with
  their price and what each adds; then Choose an invitation. After picking: the template, its
  package tag and the full "Package includes:" list.
- **Decided (2026-12-15): step 2 has its own Continue.** Once the invitation is made in the
  editor, step 2 shows Edit invitation and Continue; step 3 opens only on Continue
  (`invitationDone`). The template changes in the editor, or with Change on the done row.
- **Decided (2026-12-15): the "will be Standard" warning lives in step 2.** Before a template
  is picked, the Free box says when this year's free event is taken (another Free event in the
  cart, or one saved this year); after a free template is picked, step 2 shows the package it
  will really be (Standard, 100 RON) and the notice under it. Step 3 has no warning. The gallery
  keeps its plain prices. All by the cart's rule (`packageFor`, `freeTemplateFor`).
- **Decided (2026-12-15): Checkout's events are rows like the cart's** (`CartRow`, shared with
  the header's cart): picture, name (one line), date, Card or Website invitation, package,
  Change under it; Remove at the row's foot; price at the right; a line between events. Remove
  asks first; an event made at a checkout that stopped half way can be removed too: only the
  draft goes, the event stays on the dashboard (deleted there once past). The header's
  cart: no picture, the row itself opens Create.
- **Decided (2026-12-15):** "This uses your free event for [year]…" is a notice banner on
  Checkout; no extra "I understand" tick: the Terms tick and **Use my free event** are the
  confirm. Pay looks normal once the Terms are ticked (then "coming soon"). The Total line is
  bold everywhere.
- **Decided (2026-12-15):** done steps 1 and 3 list their answers one per line; Change is a
  box gap under them. Step numbers (a tick when done), no circles. Card hosts reach the gallery
  from step 2 through the editor's More templates; no Change template link in step 2.
- **Decided (2026-12-15): a date that has passed.** An unfinished event opened on or after
  its date opens on step 1 with "This event's date has passed. Pick a new one."; the rest is
  kept. In the cart nothing marks it: Checkout's refusal (`datePast`) sends the host to step 1,
  which is enough. One made at a stopped checkout can't take a new date: Remove.
- Later: vouchers (`context/features/pending/vouchers.md`).
- Simplify: ran 2026-12-15
- Known small edge cases left as they are: a draft's edits are dropped silently if the
  invitation was saved from the dashboard in between (only an event made at a stopped
  checkout). A half-finished Checkout can't be finished after the event day: Remove takes it
  out of the cart, the event is deleted from the dashboard. Drafts are per browser, as any cart
  is. `/create` sends every template's picture: `context/fixes/pending/create-page-weight.md`.
- **Fixed (2026-12-15):** a Checkout retry no longer stores a photo twice (each upload carries
  the draft photo's key as its name; the server answers a resend with the stored one,
  `writePhoto`), and a page opened right after the editor closed waits for its last write
  (`whileWriting` in `draft-store.ts`).
