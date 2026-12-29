# FESTIO — Core Spec (always in context)

Invitation + RSVP + event hub. One coherent product, not a bundle of tools.

**Terms:** _Event_ = the record and unit of purchase. _Invitation_ = the guest-facing page of an event.

## Stack

Next.js/React, TypeScript, Tailwind. SSR pages with dynamic components. Firebase App Hosting and Auth; API routes + Cloud Functions for backend. Firestore, region `europe-west` (hard requirement). Fonts via `next/font/google` (self-hosted at build time, no runtime Google request).

Host-uploaded images go to **Firebase Storage** (same `europe-west` region); Firestore documents hold only the resulting path/URL, never image bytes. Uploaded images stay with the kept invitation once the event closes (see GDPR); ones it no longer shows go then, the rest with Delete event or the account. From the close they are served to the event's signed-in host alone.

For forms use React Hook Form.

## Packages

Package names are tiers (Free, Standard, Signature), the same English words in every language, and they name the invitations too (see Public names below); Bespoke (later, not in the first release) is made-to-order design work quoted per job on top of a Signature event, not a fourth package (`context/features/pending/bespoke.md`). The ids are `free`, `standard`, `signature`. Each event has one package; each account gets one Free invitation a year (the code keeps `freeEventAt`; hosts read "Free invitation", never "free event"). It only ever goes up (Free → Standard → Signature); paid events can never be downgraded; no partial refunds. An upgrade costs the difference between the two packages' prices (Free → Signature 200 RON, Standard → Signature 100 RON), wherever it is offered.

| Package   | Price   | Templates                        | Seating chart |
| --------- | ------- | -------------------------------- | ------------- |
| Free      | Free    | Free simple templates only       | No            |
| Standard  | 100 RON | All simple templates             | Yes           |
| Signature | 200 RON | All templates, simple or modular | Yes           |

## Invitation kinds

**Public names (2026-12-21):** an invitation is named by its tier, the package it needs: a Free, Standard or Signature invitation; no separate kind names (no Card / Website, on the pages or in the code). `simple` and `modular` stay in the code and these docs: they say how a template is built, not what hosts see. Free and Standard invitations are simple templates (a fixed design, the host's words); Signature ones are modular (the host's own sections, their styles, palette, fonts, photos).

**Simple:** fixed template, host edits text and the reply form. Free or Standard templates; Signature can use them too.

**Modular:** host adds/removes/edits sections. Also gets template customization (palette, fonts, images). Signature only.

- Base sections, always present: header, hero/cover, location, RSVP, footer. Date & time is on by default and can be switched off, as every cover shows the date.
- **Every cover shows the event's words itself**: the names (or two plain lines), their second line and, as the style draws them, a small line, a highlight and a details line, all the Cover's own fields. There is no separate Title section.
- Optional sections: countdown, helpful notes, dress code, gift preferences, playlist, FAQ, schedule, menu, accommodation, transportation, text box, special people, story, contact.
- **Sections, palettes and font pairs are shared libraries** in `src/modular/`. Each section has one or more variants; a palette is 14 colour roles, the rest mixed from them; more may be added; a font pair is body + headings. Hosts pick a whole palette or pair, never single colours or fonts.
- **A modular template is a preset over them:** a palette, a font pair and the sections with a variant each, in the fixed order. It is a starting point the host can change later.
- Events store template, section, variant, palette and font-pair ids, so those ids are permanent. A simple event is drawn from its template; a modular one only started from it (its own choices are on the event), so a later change to a modular template doesn't reach it.

## Host flow

Date and language → pick invitation → event details → edit invitation (reply questions; modular: design, optional sections) → checkout: sign in/up and pay → share → configure & download printable → track RSVPs → (paid) seating chart.

## RSVP

- Guests RSVP **without an account**.
- One guest can RSVP for multiple people, with a name per attendee plus any requested details (age group / child-baby tagging, dietary needs, etc.).
- Hosts of every invitation, simple or modular, on every package, add optional questions from suggested ones or fully custom. Age and diet are suggested questions, on by default and required; the host can remove them. Suggested questions are locked: wording and options come from the code, only Required can be switched.
- A form holds at most 10 questions (`QUESTIONS_MAX`); every active one counts, suggested ones too.
- Suggested questions' wording follows the invitation's language.
- **The invitation's language** is set in the invitation editor only (its Language tab), saved with the invitation; the site's language to start with. Changing it swaps the template's untouched sample words and the suggested questions; the host's own words stay. The event's date is asked once, when a new event's editor first opens.
- All non-core questions are attend-only conditionals (shown only when attending).
- **No conditional question logic in v1** — explicit non-goal.
- The RSVP form closes at the start of the day before the event, or at the host's own close time.

### Answer storage rules (decided)

- Each attendee has a fixed core: their name. Always present. The RSVP status is per reply: one for everyone the guest replied for.
- Everything else is stored as answers keyed to **permanent question IDs**. Missing key = never asked. Null = asked and skipped.
- Question definitions are **archived, never deleted**; archived questions stay visible and exportable.
- A question's type and scope freeze once it's in use. Required is host-controlled but cannot be turned on once answers exist; turning it off is always allowed.

## Host dashboard

Lists active events with edit / print / guest list actions.

**Guest list** — favors simplicity and readability over event-management depth.

- Full CRUD; the host is the only one who can ever correct an RSVP. Add from scratch (phone RSVPs), edit every field, delete any RSVP.
- Optional pre-loaded guest list by name; incoming RSVPs are matched against it, unmatched names get an `UNKNOWN` tag. Host can add the unknown guest or match them to an existing (mistyped) name.
- **Export guest data** (every package): one Excel file with a summary, every reply and who hasn't
  replied yet. Any time until the guest data is deleted, frozen and past events too. Made on
  request, never stored; limited per account and hour.
- Same name as an earlier reply → saved as sent, shown to the host as `DUPLICATE` to sort out. The guest is never told: they must not learn who already replied.

## Print

Every event has a downloadable printable invitation: **one PDF, made for a print shop** (real
shapes and letters, 3 mm of bleed on every side with the cut line marked, photos at 300 dpi where
the upload allows). Not editable, and no image files: online, hosts share the link.

- **Simple:** the front is the online invitation itself, no separate layout; the host's two lines,
  the QR code and the link are on the back, or inside a folded one. Made at A6 (a folded one's
  sheet at A5); it stays sharp at any size.
- **Modular:** a concertina card, one strip of four A6 landscape pages printed on one side: a
  print cover for the invitation's cover style, then what the host picks for pages 2 to 4 (text
  and location; schedule or helpful notes; reply, with contacts), in the paper's own plain style
  and the invitation's palette and fonts. The location is always on it, never twice. No
  free-form editing. The strip is 148 × 420 mm, for a print shop.
- **Both:** coloured paper or white; Save keeps unfinished settings, Export only a complete card.
  Nothing edited for print reaches the online invitation. Exports are limited per account and hour.

Full spec in `context/features/print.md`.

## Lifecycle

- Invitations can be saved at any time, public or not. Event details, content and template stay editable; only the **event date** is locked, from the start of the event day.
- Visibility per invitation: **Hidden / Public / Protected**. Protected reveals a password field (min 4 chars, letters or digits). The password is printed on the physical card, directly below the link.
- Saving an invitation's changes while not Hidden (and not frozen) requires acknowledging a blocking warning that guests won't be notified (shows current RSVP count); host must agree or cancel. Event settings has no such confirm: each change guests would notice (date, link, password, visibility, an earlier close) raises its own warning the host must tick before Save unlocks.
- **Freeze event** (the host's word for calling it off or postponing it without a date): only before the event's day; host re-enters password and writes a note. The RSVP form closes; guests see only the note, in the invitation's look, with no heading from Festio (Protected asks the password first). While frozen the host edits everything but the date (the invitation, print, Event settings, the note, the guest list); the event never closes and keeps its link.
- **Reopen:** any time while frozen, with a date still to come (a new date resets a custom reply close). With replies on record the host chooses: keep them, or delete them and start fresh (password; replies only, the guest list and seating chart stay; the questions unlock). With its guest data deleted, it reopens empty.
- **After the event:** from the day after, unless frozen, the invitation, print settings and Event settings are view only (the printable can still be exported); the guest list stays editable until its data is deleted. The invitation stays open at its link, reply form closed, until the event closes; then it is the host's alone (see GDPR).
- **Postpone** = change the date, or freeze it until the new date is known. Notifying guests is the host's responsibility in both cases; nothing is automated.

## Seating chart (paid)

Standard and Signature only. Not built yet.

## Security

- Links are the host-chosen slug as a subdomain, e.g. `maria-birthday.festio.eu`; the host app stays on `festio.eu`. Slugs are unique across Festio; slugs that clash with Festio's reserved subdomains are rejected.
- Links are guessable. Privacy comes from Protected mode; the link editor tells the host so.
- The guest list is never shown on the invitation page.
- `noindex` headers — invitations must never be indexed.
- Hosts must enter their expected guests (people), shown to them as **Guests invited**: every person a reply is for counts against it, coming or not. Replies are shown against it and may pass 100%. The form pauses at a hidden reply cap: the larger of expected + 50% or expected + 20, both set in `src/lib/config.ts`. The cap stops the host too: they can't add people past it, only edit or delete. Guests invited is at most 600; bigger events contact us. Hosts are told only that the form pauses if far more replies come in than expected, and that they can raise the number anytime.
- Rate limiting by IP, by the server, on RSVP submissions (e.g. 5 per link per hour) and wrong passwords; host saves per account (150 an hour). Invitation page views are not limited: the page's records are cached on the server, so repeated views cost little; if abuse shows up, a limit goes in front of the site.

## GDPR

- Host = data controller, Festio = data processor, via a DPA in the Terms.
- Two steps, a set period after the event. Currently 60 days — **must be a single configurable parameter, never hardcoded.**
  1. **Delete guest data:** the replies, the guest list and the seating chart, nothing else. Festio does it at the 60 days (a frozen event's 60 days after its latest freeze); the host can do it sooner once the event's day has passed, or any time while it is frozen. The event keeps its link, its invitation at that link (reply form closed) and its settings. Only the coming / not coming totals are kept, not the breakdowns: a small count can point to a person.
  2. **Closing**, only at the 60 days and never while frozen (deleting the guest data first if it is still there): the invitation leaves its link, the link is blocked for a year, then freed; the editor locks. The invitation (content, design, images, print settings) stays in the host's account as a keepsake, view only, until the host deletes the event or their account.
- **Delete event** (once past, or any time while frozen): everything goes, and it leaves the dashboard; payment records, the blocked link name, the free-event mark and one more in its template's count (`templateCounts`, a number only) stay. A closed event still shows on the dashboard: its name, when it was held, when its guest data was deleted, its invitation.
- The event's Key dates and its guest list say what happened: frozen, reopened, guest data deleted (by the host or by Festio).
- Plain-language privacy notice on the RSVP form: what's collected, who sees it, retention.
- Consent both ways: host uses guest data only for this event; guest agrees to that use.

## Template architecture (hard constraints)

Structure is fixed by invitation type; design varies per template.

1. **One file per template.** Adding a template = adding a single file. No registration step, no edits elsewhere. It then appears in the app automatically.
2. **All dynamic data lives in that file:** identity and display name, the package it needs (simple templates: Free or Standard; modular: Signature), recommended event types, palette, fonts, background, recommended print size, the editable fields (labels, input types, defaults, limits), for modular templates the palette, font pair and sections they start from (the sections themselves live in the shared library), and the design itself.
3. **Single-place edits.** Changing a colour, font, default, or field must never mean editing the same value in two places.
4. **Never break existing events.** A template edit must not destroy content hosts already entered. Changes that can't be applied safely must not be applied to events already using the template.

## Design system

Desktop-first, fully mobile responsive. Nav collapses to a drawer on mobile. Smooth transitions, card hover states, toasts for user actions, loading skeletons for async content.

Base app fonts — for the app's UI use the combination of Work Sans and Libre Baskerville google fonts.
**Invitations have their own independent fonts and are not bound by this.**

Base app palette — the `@theme` tokens in `src/app/globals.css`, named by role, not hue, so a
colour can change without renaming: neutral, primary, secondary, accent, info, warning,
danger, white. Use token names (`bg-primary-700`), never raw hex.
**Invitations have their own palettes and are not bound by this.**

Base app corners — one token, `--radius-ui` in `src/app/globals.css`. Use `rounded-ui`
(`rounded-t-ui`, …) for every box, button, field and tab, never a fixed radius; `rounded-full`
only for circles. **Invitations keep their own corners.**

## Out of scope for v1

Conditional RSVP logic, exports other than the printable's PDF and the guest data's Excel file, add-to-calendar / guest reminders, photo gallery, free-form print layouts.

## Unsettled — ask, don't assume

- **Firestore schema and document shapes.** The Zod schemas in `src/db/schemas/` are the current shapes. Before adding collections, fields, or changing a shape, ask rather than assume. The answer-storage rules under RSVP are decided and hold regardless of final layout.
- Which field input types templates need (text, long text, date, time, image, ...).
- How a guest holding only a printed invitation reaches the online RSVP form (printed URL / QR / host shares separately).
