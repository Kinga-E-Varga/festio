# Repo Map

Where things live. Check here before searching the codebase.

## Detail maps — read before working there

- **Modular** — `src/modular/`, `src/components/modular/`, `src/components/envelope/`:
  read `context/map/modular.md`.
- **Dashboard** — `src/components/dashboard/`: read `context/map/dashboard.md`.
- **Lib** — `src/lib/`: read `context/map/lib.md`.
- **Database** — `src/db/`, `seed/`, the Firebase config: read `context/map/db.md`.
- **Tests** — `tests/`: read `context/map/tests.md`.

## Routes — `src/app/`

Two independent route trees, each its own root layout (Next.js can't have two
differently-named dynamic segments as app-root siblings, so they can't share
one) — see the comments in `[locale]/layout.tsx` and `invite/[invite]/layout.tsx`.

**Host app**, locale-routed via `next-intl` (EN unprefixed, RO/HU under
`/ro`, `/hu`):

| Path                                              | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `[locale]/layout.tsx`                             | Root layout for the host app — fonts, `NextIntlClientProvider`, global chrome                                                                                                                                                                                                                                                                                                                                                      |
| `[locale]/page.tsx`                               | Landing page                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `globals.css`                                     | **All** Tailwind v4 theme config lives here (`@theme`). No JS config file.                                                                                                                                                                                                                                                                                                                                                         |
| `[locale]/invitations/[id]/page.tsx`              | Host-side invitation editor; a deleted event's kept invitation view only (`KeepsakeView`)                                                                                                                                                                                                                                                                                                                                          |
| `[locale]/prints/[id]/page.tsx`                   | Host-side printable invitation                                                                                                                                                                                                                                                                                                                                                                                                     |
| `[locale]/templates/page.tsx`                     | Template gallery: every template as a card, filters in the address (`src/components/gallery/`)                                                                                                                                                                                                                                                                                                                                     |
| `[locale]/templates/[id]/page.tsx`                | Template page: a bar (back, name, phone / desktop, Use this template) over the invitation as guests see it, envelope included (`TemplateScreen`; `?frame` is the invitation alone, for its iframe)                                                                                                                                                                                                                                 |
| `[locale]/templates/[id]/edit/page.tsx`           | The editor on a draft (`?draft=`, `DraftEditor`); in development without `?draft`, the old in-memory editor with Finalize; in production it redirects to `/create?template=<id>`                                                                                                                                                                                                                                                   |
| `[locale]/create/page.tsx`                        | Create your event (`CreateFlow`): the steps from the invitation to the cart; opens signed out, `noindex`; without `?draft` opens the one unfinished event (older unfinished ones are removed) or starts one at once; `?template=<id>` takes that template into the editor (the unfinished event moves to it) or starts with it, `?draft=` opens a draft, `?fix=<reason>` (with `?draft`) reopens the step a Checkout refusal needs |
| `[locale]/checkout/page.tsx`                      | Checkout (`Checkout`): the cart's events, their prices, the total, the Terms tick, Pay (coming soon) or Create my event; `noindex`, asks for a sign-in                                                                                                                                                                                                                                                                             |
| `[locale]/dashboard/page.tsx`                     | Dashboard home                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `[locale]/dashboard/layout.tsx`                   | Dashboard shell wrapper                                                                                                                                                                                                                                                                                                                                                                                                            |
| `[locale]/dashboard/events/[id]/page.tsx`         | Event Overview — the event's own home (no events list: Home lists them all)                                                                                                                                                                                                                                                                                                                                                        |
| `[locale]/dashboard/events/[id]/details/page.tsx` | Event editor (Event details)                                                                                                                                                                                                                                                                                                                                                                                                       |
| `[locale]/dashboard/events/[id]/guests/page.tsx`  | Event guest list                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `[locale]/dashboard/events/[id]/report/page.tsx`  | Draft: report a flood of unexpected replies                                                                                                                                                                                                                                                                                                                                                                                        |
| `[locale]/dashboard/settings/page.tsx`            | Settings: the account's own page, an empty line over its title; for now only Delete account                                                                                                                                                                                                                                                                                                                                        |
| `[locale]/sign-in/page.tsx`, `sign-up/page.tsx`   | Sign in / sign up (`AuthPage`); signed in, they go to the dashboard                                                                                                                                                                                                                                                                                                                                                                |
| `[locale]/auth/action/page.tsx`                   | Where Firebase's email links open (console's custom action URL): confirm the email, or a new password (`AuthAction`); follows the link's `lang`                                                                                                                                                                                                                                                                                    |
| `[locale]/contact/page.tsx`                       | Contact: a "coming soon" notice until the form (`features/pending/contact-page.md`)                                                                                                                                                                                                                                                                                                                                                |
| `[locale]/pricing/page.tsx`                       | Pricing: a "coming soon" notice until the page is built                                                                                                                                                                                                                                                                                                                                                                            |
| `[locale]/features/page.tsx`                      | Features: what Festio does in detail (`Features`, the list moved from the home page); About Festio's Learn more links lead here                                                                                                                                                                                                                                                                                                    |

**Guest invitation**, outside next-intl entirely, no language switch:

| Path                         | Purpose                                                                                                                                                                                                                       |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `invite/[invite]/layout.tsx` | Its own root layout — same fonts/chrome; `lang` and the message catalog come from the invitation's own `language`                                                                                                             |
| `invite/[invite]/page.tsx`   | Public guest-facing invitation, simple or modular (the modular design resolved here, `guestDesign` sending only what is shown). URL is its subdomain (`maria-birthday.festio.eu`) — `src/proxy.ts` rewrites it here invisibly |

**Never on a live site** (`pageExtensions` in `next.config.ts`): a `route.dev.ts` is a route only on `npm run dev`, a `route.testing.ts` only in the test builds. Dev: `api/dev/template-draft/route.dev.ts` — the dev editor's Finalize (`/templates/<id>/edit`, no `?draft`): writes `drafts/templates/<id>.json` (git-ignored) for the `template` skill; `api/dev/sample-photo/route.dev.ts` — the dev editor's Upload photo: saves a picked photo into `public/modular/samples/`, answers its path. Tests: `api/test/db-count/route.testing.ts` — the read and write counts `npm run cost` takes after each page (`src/db/count.ts`); 404 unless counting is on, which needs the emulators.

**Photos API** (`api/photos/`): `route.ts` — POST, a modular host's upload at Save (signed in, own event, modular template, WebP or JPEG up to 4 MB, a folder under `PHOTO_FOLDER_MAX` files, body size checked first; answers `{ path }`); `[event]/[photo]/route.ts` — GET, a stored photo for guests and the editor; a closed event's for its signed-in host alone, `private` (`photoAudience`) (cached `PHOTO_CACHE_SECONDS`, a day, so a deleted photo leaves caches soon; `noindex`, `nosniff`; `imageSrc` builds its address, which has no dot because `next.config.ts` rewrites a missing file name).

`[locale]/not-found.tsx` — a host page's `notFound()` (`MissingPage`, in the host's language).

`robots.ts` — `/robots.txt`: crawlers kept off every site but the live one (`PRODUCTION_DOMAIN`, `src/lib/domain.ts`).

`global-not-found.tsx` — every 404 of an address no route matches (`experimental.globalNotFound`), outside both root layouts: an invitation subdomain's or the host app's `MissingPage`, in English.

`fonts.ts` — the app-wide `next/font/google` declarations (Work Sans +
Libre Baskerville), shared by both root layouts.

`ReactGrab.tsx` — dev-only React Grab script, also in both root layouts.
Lives in `app/` because `beforeInteractive` scripts belong to a root layout.

`PaletteSwitcher.tsx` / `PalettePicker.tsx` — dev-only palette switcher, host
layout only, off until `?palette=on` (`context/dev-tools/palette-switcher.md`).

## i18n — `src/i18n/` and `messages/`

- `src/i18n/routing.ts` — `next-intl`'s locale list/default/prefix strategy.
- `src/i18n/navigation.ts` — locale-aware `Link`/`useRouter`/`usePathname`; every host-app component under `[locale]` imports these instead of `next/link` / `next/navigation`.
- `src/i18n/request.ts` — per-request message loading, for the host app's own locale.
- `src/i18n/messages.ts` — `loadMessages(language)`, the only place the path to `messages/` is written. Guest pages call it directly: an invitation's language is its own, not the request's. `loadGuestCatalogs()` — the guest namespaces of every language, for a draft's editor, which learns the invitation's language only in the browser.
- `src/proxy.ts` — the proxy (Next.js 16 renamed `middleware.ts`). Decides by host (`siteFor`): an invitation subdomain's `/` goes to its invitation, outside next-intl; anything else there, and `/invite/…` on any host, to an address that 404s; `www` to the base domain; the base domain to next-intl's locale routing.
- `messages/{en,ro,hu}.json` — message catalogs. `Rsvp`, `Print`, `Sections`, `Envelope` and `Missing` are guest-facing and follow the invitation's `language`; `Nav`, `TopBar`, `Footer`, `Dashboard` and `Rail` follow the host's locale. Nav and footer wording lives here, not in `src/mock/dashboard.ts` — that file carries only the keys.

## Templates — `src/templates/`

One file per template, **auto-discovered — no registration step.**

Two folders: `simple/` (basic invitations) and `modular/` (custom invitations). An id is unique across both.

- `index.ts` — `loadSimpleTemplate(id)` imports `./simple/<id>` only; the print page uses it, so a modular template is not found there. `loadTemplate(id)` (the `/templates/<id>` page, the host's invitation page, the guest page) tries `simple/`, then `modular/`. `loadEventTemplate(event, load)` — an event's template by either loader, or the 404 page. `modularTemplates()` lists every modular template (`import.meta.glob`). Adding a template never touches this file.
- `simple/<id>/index.tsx` — a simple template (e.g. `simple/wolf-dance/`). Holds identity, package, palette, fonts, editable fields, sections, design. A field's `fallback` is `LocalizedText`: all three languages when it is a phrase, a plain string when it is sample content.
- `modular/<id>/index.ts` — a modular template (e.g. `modular/olive-garden/`), a preset only: `kind: "modular"`, palette id, font-pair id, `{ section, variant }` list, and `values` — only the samples it changes from `DEFAULTS`.
- `TemplateCard.tsx` — a simple template's card, loaded in the browser from `simple/`.
- `index.ts` also lists every template: `simpleTemplates()` and `modularTemplates()`, each a glob, by name.
- `gallery.ts` — `galleryItems(library, language)`: every card of the gallery, its entry (what it lists, a modular one's colours from its palette) and its picture's source together; a template that can't be drawn is left out here only.
- Every template sets `styles` (1–3, the gallery's Style filter); a simple one also `colorFamilies` (its two main colours) and `scheme` beside its palette (modular ones get both from the palette).

## Gallery — `src/components/gallery/`

`/templates`. The page (server) draws every template's picture and card; `GalleryGrid.tsx` (client) reads the filters from the address and hides the cards that don't match, so a filter never asks the server.

- `GalleryCard.tsx` — one template: its picture once near the screen (`WhenVisible.tsx`), the price badge, its colours along the foot on hover (always on touch screens; `swatches`, from `galleryItems`), the name and its package; opens `/templates/<id>` through `CardLink.tsx` (keeps `?draft=` and the Event filter `?kind=` from the address).
- `galleryPicture.tsx` — a template's picture drawn on the server (a simple card with its sample words, a modular cover); the cards and Create's invitation step. `TemplatePicture.tsx` — a frame at the card's shape for it, `width` wide: Create's invitation step and draft rows.
- `GalleryPreview.tsx` — `ModularCover` (the cover alone, `coverDesign`) and `SimpleCard` (the card on its ground), both laid out at the Overview's picture size and shrunk at one fixed scale.
- `FilterBar.tsx` — the filters: dropdowns from `nav` up, a Filters button and a panel from the foot below it; each choice a new address: Event, Package (Free / Standard · 100 RON / Signature · 200 RON), Colour, Style. `useFilterLabels.ts` — their words.
- `styles.ts` — the card's fixed size (`CARD_WIDTH`, `CARD_VARS`), the grid, the badge, the phone panel's chips and the colour swatch.
- The lists and the filter logic are `src/lib/gallery.ts`.

## Invitation — `src/components/invitation/`

- `Invitation.tsx` — owns both the card and the reply panel (one tree per panel).
- `HostInvitationEditor.tsx` — host editing wrapper; `EditPanel.tsx` — the edit surface.
- `EditorFrame.tsx` — the editors' page: the invitation or sheet, and the labelled strip at its right edge (Save or Export, the panel's views, Quit; Save last in the phone's top bar); the side panel opens beside it (the strip's width is `--spacing-strip`). Shared by the simple and modular editors and the print page; `StripButton` is one strip button (also the preview's Finalize). `SidePanel.tsx` — the panel itself: the open view's title and an X, then the caller's fields.
- `RsvpPanel.tsx` / `RsvpForm.tsx` / `useRsvpForm.ts` — guest RSVP. `RsvpQuestion.tsx` — one question in the form, suggested or the host's own (text, yes/no, choice).
- `KeepsakeView.tsx` / `KeepsakeInvitation.tsx` — a kept invitation once its guest data is deleted: view only, reply form closed, a bar back to the event.
- `InviteNotice.tsx` — a guest page in the invitation's look standing in for it: `PasswordGate.tsx` (Protected), `FrozenNotice.tsx` (frozen). Its look (`NoticeLook`): `notice-look.ts` for a simple template, `src/components/modular/notice-look.ts` for a modular design. `useReplySend.ts` — a reply form's Send and its outcomes, shared by `RsvpPanel` and the modular RSVP section. A link whose event's data is deleted gets `MissingPage` (`src/components/MissingPage.tsx`, Festio's look) instead; an unknown or Hidden one, `invite/[invite]/not-found.tsx` (the same page).
- `ScaledStage.tsx` — scales the invitation to its container; `scale` given, it doesn't measure (the gallery). `stageScale` — the fit itself.
- `useInvitationSave.ts` — Save for both invitation editors: the confirm, then an optional `prepare` (the modular editor's photo upload), one save at a time, the version, the toast.
- `LanguageTab.tsx` — the Language tab, both editors: what it is for, a search, every language in its own box (named in its own language, A–Z), the current one ticked. The strip shows its code (EN) in place of an icon (`StripView.text`).
- `PanelTabs.tsx` — the Design / Content / Language tabs (`TABS`, `useTabViews` for the strip), shared by both invitation editors; the reply questions are in Content (a modular invitation's RSVP card, a simple one's Reply form card, after its Invitation card; both start closed).
- `PanelSwitch.tsx` — the side panel's on/off switch; `Switch`, the switch alone (`md`, `panel` on the Design tab's switch cards, or `sm` on Content's head bars).
- `DraftDate.tsx` — `DraftDateContext` (set by both editors on a draft only) and `DraftDateInput`: the event's date as a Content tab field until Checkout.
- `useGuestMessages.ts` — the words both editors' previews are drawn with, in the invitation's language.
- `useEditing.ts` — whether an editor's side panel is open: open on arrival where it sits beside the invitation, shut where it would cover it. The simple, modular and print editors.
- `styles.ts`, `icons.tsx` — local to invitations.

## Editor pieces — `src/components/editor/`

What every editor's side panel shares: the modular Design and Content tabs, the simple editor and the print panel.

- `TypePicker.tsx` — the Design tab's top, both editors: Type, the package a template needs (Free / Standard / Signature; on a draft with its price, `usePackageLabel`), then that package's templates as pictures; a template built the other way (`simple` / `modular`) opens its editor (`TypeChoice`; a draft's `switchTo` keeps each type's work in `Draft.kept`, a made event's `useTemplateLeave` carries it, `carry.ts`). On a Signature invitation it says "Started from <template>", none marked: a pick, the same one too, starts again from its look (`StartAgainDialog` asks first when the host changed theirs, `lookChanged`). On a made event only the templates its package covers, and on a paid one the Free templates listed under Standard (no Free choice: they cost the same there). `PackageUpgrades.tsx` — in a made simple invitation's Type when its package doesn't cover Signature, rolled out after its packages: a band per package above its own ("Upgrade to Standard", the difference at the right), to Event settings' package card.
- `carry.ts` — a made event's switch of type, in memory until Save: the type left (its unsaved card and photos), the language and questions, taken up by the other editor (`useCarried`), by the browser's Back too, each card with the language its words are in; dropped once the page is left, and `?template=` goes from the address at once; Save sends the other type's card along as `kept` (`keptToSend`).
- `ContentCard.tsx` — one Content card, both editors: its number and name on a bar, its fields rolling out under it.

- `styles.ts` — the bars' classes: `BAR_SURFACE`, `SECTION_CARD`, `SECTION_REVEAL`, `SECTION_NAME`, the mark (`MARK_SLOT`, `BOX_MARK`, `BOX_MARK_STROKE`, `BOX_GAP`), a style's band (`DESIGN_BAND`, `DESIGN_BAND_BUTTON`).
- `SectionBar.tsx` — a card's top row: its mark, its name, the arrow. `RollPanel.tsx` — `RollPanel` (rolls out what is under a bar) and `RollArrow` (its arrow, "Change" / "Close").
- `VariantBands.tsx` — choices in bands under a bar, the current one ticked (a section's styles).
- `PickCard.tsx` — a card whose bar rolls out a choice (the envelope's opening, print's card style). `SwitchCard.tsx` — an on/off card (print's background). `EnvelopeCard.tsx` — the Design tab's Envelope group (modular and simple editors). `MoreTemplates.tsx` — the Design tab's More templates link, to the gallery, on a draft's editor (both editors; the simple one shows the template's name above it).

## Create — `src/components/create/`

`/create` and `/checkout`: a draft is kept in the browser (IndexedDB) until Checkout; nothing reaches the database before it. Once its details are done it is in the cart (`draftReady`).

- `CreateFlow.tsx` — the page's steps in `StepRow`s (when, invitation, details, in your cart), the open one, the price notice. `StepRow.tsx` — one step: done (answer in a line, Change), open (fields) or later (greyed).
- `WhenStep.tsx` — the draft editor's first card (no date yet): the date and the invitation's language. `InvitationStep.tsx` — step 1: the chosen template (its picture) or to the gallery. `DetailsStep.tsx` — step 2: name, date, link (`SlugField`), Guests invited; the price notice. `InCartStep.tsx` — step 3: in the cart, its package and price, Go to checkout or Create another event. `Checkout.tsx` — `/checkout`: the cart's events, the total, the email check, the Terms tick (`TermsBox`), Create my event or the paid "coming soon". `PackagePrice.tsx` — a package's tag and price; `usePackageLabel`, a package as a choice ("Standard · 100 RON"). `CartRow.tsx` — one event in the cart (the header's cart, and Checkout with its picture): name, date, package, Change and Remove, the price at the right; `RemoveDraftDialog`, Remove's question; `CartTotal`, the bold Total line (the header's cart, step 3, Checkout). `template-facts.tsx` — every template's facts and small picture for both pages (server).
- `TemplateScreen.tsx` — the template page: the dark bar (back, name, phone / desktop switch, Use this template) over the invitation in an iframe (the page with `?frame`), so the phone view lays out as on a phone. `UseTemplate.tsx` — its Use this template: on a draft, straight to the editor with this template; else `/create?template=`. `TemplateView.tsx` — the invitation alone, drawn in that iframe.
- `DraftEditor.tsx` — `/templates/<id>/edit?draft=`: the simple or modular editor on a draft; a draft made on another template brings what its host changed (`applyTemplate`, `ownValues`) and moves to this one with the editor's first write; a draft without a date opens under the first card (`WhenStep` in a `Dialog`, `begin`). `useDraftEditing.ts` — its edits, written to the browser after `DRAFT_SAVE_DELAY_MS` of quiet.
- `useCreateDraft.ts` — the open draft: made, read, changed, step by step. `useDrafts.ts` — every draft, newest first (the cart); `useCart.ts` — the cart: the ready drafts, each one's package (`src/lib/cart.ts`), the total, `packageFor` a draft not in it yet. `draft-store.ts` — IndexedDB (`DraftsUnavailable` where there is none), a change event on `window` so the cart follows in the same tab; reads wait for an editor's writes still running (`whileWriting`).
- `finish-draft.ts` — Checkout's work in the browser: `createEvent`, then the photos, then `saveInvitation`, then the draft removed.
- `links.ts` — `galleryFor(draft)`, `REOPENS` and `fixFor` (a Checkout refusal back to its step). `zone.ts` — the browser's time zone, `tomorrowIn`. `styles.ts` — local to Create (`BAR_BUTTON`, `PREVIEW_FRAME`, …).

## Print — `src/components/print/`

- `PrintEditor.tsx` — the page shell: host action bar, panel, preview.
- `PrintPanel.tsx` — the print settings form; `PrintPreview.tsx` — the card, flipped or folded.

Geometry (`.sheet`, `.sheet-view`, `.leaf`, `.flip`, `.fold`, `.sheet-form`) lives in `globals.css`.

## Auth — `src/components/auth/`, `src/actions/auth.ts`, `src/lib/reauth.ts`

- `AuthPage.tsx` — the sign-in and sign-up pages' card, in `AuthShell.tsx` (the logo over one card; `AuthTitle`; `Field`, a form field of the auth cards). `TermsBox.tsx` — a Terms tick and its words (sign-up, a new Google account's step, Checkout). `AuthForm.tsx` — email + password and Google, the Terms step for a new Google account, Forgot password? (`ForgotPassword.tsx`); on sign-in, `?deleteUnfinished` (`DELETE_UNFINISHED_PARAM`) shows that an account deletion stopped halfway. `AuthAction.tsx` — `/auth/action`'s card: confirm the email on a press, or a new password; `ExpiredCard` for a link that can't be used.
- `src/lib/auth-problems.ts` — Firebase's errors as the host's problem (`problemOf`), `EMAIL_PATTERN`. `src/lib/email-actions.ts` — the emails sent from the browser (confirm, reset); `email-resend.ts` — the signed-in host's resend (signs the tab in, loads Firestore). `src/actions/email.ts` — `confirmEmail` (asks Firebase, sets the `users` card's `emailVerified`).
- `src/actions/auth.ts` — `startSession` (ID token → `users` card if new → `__session` cookie), `signOut`.
- The browser signs in through `src/lib/firebase-client.ts` (auth only; Firestore for live updates is `firebase-live.ts`), in memory only; the cookie keeps the host signed in.
- `src/lib/reauth.ts` — `confirmIdentity(login)`: asks for the password (or Google's popup) before a step that can't be undone, returns a fresh ID token. The server checks it with `freshSignIn`.

## Server Actions — `src/actions/`

Host actions go through `host-save.ts` (`hostSave`: signed in, within the account's saves this hour (`countHostSave`; `limit: "sent"` for a sent tick, `false` for `checkSlug`, a lookup), the card's schema, the save, refusal, refresh) and return `ActionResult`; ownership is checked by `ownEvent` inside the write's transaction. The saves themselves are in `src/db/writes/`.

- `event.ts` — `saveEventSettings`, `savePrintSettings`, `freezeEvent`, `reopenEvent`, `deleteEventNow` (the guest data), `deleteEventWhole` (the whole event).
- `slug.ts` — `checkSlug` (is the link free; `eventId` null for an event not made yet, then no own link to ignore and `year` for the suggestions).
- `new-event.ts` — `createEvent` (Checkout: the event's card, its link and the free-event mark, in `writeNewEvent`; the browser then uploads photos and saves the invitation).
- `invitation.ts` — `saveInvitation` (simple and modular).
- `guests.ts` — `saveGuestChanges` (the replies), `saveGuestListOn` (the pre-loaded names), `markNameSent` (one name ticked sent, counted apart from saves).
- `host.ts` — `markRepliesSeen` (sets `lastVisit`), `loadLatestReplies` (the side panel's latest replies, when it opens).
- `auth.ts` — see Auth.
- `email.ts` — `confirmEmail`, see Auth.
- `account.ts` — `deleteAccount` (a fresh sign-in, then `deleteOwnAccount`; ends the session; `unfinished` when it stopped halfway).
- `guest.ts` — the guest's own, no sign-in: `unlockInvitation` (a Protected password → the `unlock-<slug>` cookie), `sendReply` (the reply, checked in `writeGuestReply`).

## Landing — `src/components/landing/`

- `LandingNav.tsx` — the bar's nav, at its left from `nav` up: Invitations and its dropdown (all, then `NAV_KINDS`, the four most popular, each opening the gallery filtered), Pricing, Contact; below it a menu button and the same links, with Home, in a nav sliding from the left.
- `LandingHeader.tsx` — the top bar of the home page, Features, the gallery, Create and Checkout (`TOP_BAR` and the bar's icon and link bundles in `dashboard/styles.ts`, shared with the template page): the links at the left, the logo in the middle (beside the menu button on phones). On the home page (`deep`, `.home-bar`) clear, the logo big under it, shrinking into it as the page scrolls (`HomeLogo.tsx`, `.home-logo` in `globals.css`). Its right end is `HeaderIcons.tsx`: cart (a dot when it isn't empty) and account, each opening `HeaderPopover.tsx` (what the dashboard's side panel shows for it, in a box under the icon), and Dashboard from `lg`; signed out, the words Sign in instead.
- The home page's sections, in order: `Hero.tsx` (the tagline, Create event, Learn more, the wolves: `HeroWolves.tsx`), `AboutFestio.tsx` (the seven steps: `StepSwipe.tsx`, `StepPicture.tsx`, their pictures in `AboutThings.tsx`), `TemplatesSection.tsx` (`TemplateCarousel.tsx`), `PackagesSection.tsx` (three columns from `lg`, `PackagesTable.tsx` below it; their shared rows in `package-rows.ts`), `GetStarted.tsx` (`GetStartedCall.tsx`: Create event and the monkeys, `GetStartedMonkeys.tsx`). All on the light lined ground (`Landing` messages).
- `useScrollPart.ts` — `--part` (0 to 1) as the page scrolls: the wolves apart, the monkeys together. `CarouselControls.tsx` — the arrows and dots of both carousels. `MoreLink.tsx` — a quiet link with an arrow (`MORE_LINK`).
- `Features.tsx` — the Features page's list (`AboutList.tsx`), its pictures `AboutThings`' too. `styles.ts` — local to the landing pages.
- `EventCreatedToast.tsx` (in `dashboard/`) — "Your event is ready." once, from `?created` (`CREATED_PARAM`), set by Create's last step.
- `AccountDeletedToast.tsx` — "Your account was deleted." once, from `?accountDeleted` (`ACCOUNT_DELETED_PARAM`), set by Settings.
- `SiteFooter.tsx` — the site footer (links, search, language switcher); the landing page only, dashboards have none.

## Lib — `src/lib/`

One file per concern, plain functions, no React unless named `use…`. **`config.ts` holds every tunable number** (GDPR retention, reply cap, rate limits, …) — never inline them. File by file: `context/map/lib.md`.

## Database — `src/db/` and `seed/`

Server only, Admin SDK. `reads/` (the pages' reads; `access.ts` is the shared check every host page and action starts with), `writes/` (the saves, no Next or React), `schemas/` (one Zod schema per card), `paths.ts`, `limits.ts`. `seed/` and `npm run emulators` for dev data. File by file: `context/map/db.md`.

## Tests — `tests/`

Vitest on its own emulator: `lib/` (plain functions), `writes/` (the saves), `app/` (`npm run test:app`), `cost/` (`npm run cost`), `helpers/`. Details: `context/map/tests.md`.

## Other

- `src/types/` — `draft.ts` (`Draft`, `CreateStep`, `DraftDetails`: an event being made), `actions.ts` (`ActionResult`, every Server Action's return), `envelope.ts` (the envelope's colour roles), `invitation.ts` (incl. `TemplateModule`, a union of simple and modular), `modular.ts` (sections, palettes, pairs, modular templates), `dashboard.ts`, `print.ts`, `guests.ts` (the guest list's view shapes)
- `globals.css` tokens worth knowing: `--spacing-strip` (the editors' strip at the right edge, `EditorFrame`, and its skeleton), `--spacing-reply-peek` (a simple invitation's reply peeking at the foot below the invite breakpoint; the template page's floating bar sits above it).
- `src/mock/dashboard.ts` — the nav, account and footer keys only; `src/mock/inv-img/` — the print preview's placeholder front
- `src/components/icons.tsx` — app-wide icons
- `src/components/MissingPage.tsx` — a page that isn't there, in Festio's look: an invitation link that opens nothing, one no longer available, any other address. Drawn by `NoticeCard.tsx` (the logo over a small card with a title and a line), which the contact page uses too
- `art/` — Inkscape sources of the drawn art, outside `public/` so they're never served and outside Tailwind's scan: `covers/` (a cover's own, Wildflower's corners), `drawings/` (the drawings hosts pick, `src/modular/drawings/`) and `landing/` (the home page's pictures: the wolves, the cat, the monkeys, built by hand into `public/landing/`). Built into `public/modular/cover/` and `public/modular/drawings/` by `.claude/skills/cover/svg.py`
- `functions/` — the Cloud Functions, their own package (`npm ci --prefix functions` once). `src/index.ts` only wraps work in `src/db/writes/`: `nightlyCleanup`, 03:00 Bucharest time, `europe-west4`, runs `runCleanup` as its own account `festio-functions` (Firestore `datastore.user`, `firebaseauth.admin` to delete the logins of marked accounts, `storage.objectAdmin` on the bucket only). `npm run build:functions` type-checks it and bundles it with esbuild into `lib/` (git-ignored); `firebase deploy` builds it first. The Functions emulator loads it with `npm run emulators`, but a timed function never fires there: the tests call `runCleanup` directly. **`firebase-admin` is in both `package.json` files** (the root's for the app and tests, `functions/`'s for the deployed bundle): upgrade both together (`tests/lib/functions-deps.test.ts` fails if they differ).
- `.github/workflows/staging.yml` — CI, on pushes to `main` only: every check, then `festio-staging` gets the commit (rules, indexes, functions, rollout, smoke check).
- `scripts/rename-signature.mjs` — one-off, delete once run on every real project: the Custom package's stored ids (`package`, payment `product`) rewritten to Signature's; a dry run unless `--write`
- `scripts/look.mjs` — `npm run look`: measure or screenshot a page of the dev server (Playwright), `context/dev-tools/look.md`
- Config: `next.config.ts` (`X-Robots-Tag: noindex` on `/_next/image` and `api/photos`; no invite rewrite: the proxy routes invitations; one `afterFiles` rewrite sends a missing file name to the 404 page), `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`
