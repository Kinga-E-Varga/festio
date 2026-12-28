# Current Feature: Signature printable

## Status

Completed

## Goals

The print page for Signature (modular) invitations, as simple ones already have. Today it says
not found.

- **A concertina card:** four A6 landscape pages on one strip, printed on one side, folded three
  times. Opened and closed with a click in the preview.
- **Page 1:** a print cover of its own for each of the eight online cover styles, in its look
  but laid out for the page. The details line stays only on Birthday cake.
- **Page 2, the host picks:** Text, Text + location, or Location.
- **Page 3, the host picks:** Location, Schedule, or Helpful notes (dress code,
  gifts, or both stacked).
- **Page 4, the host picks:** Reply, or Reply + contact.
- **Always right:** the location is always on the card and never twice (Text alone on page 2
  makes page 3 the location); only what the invitation shows online is offered; what doesn't fit
  is greyed out and says why.
- **The text** (one field, no smaller line under it) starts as the online text box's larger words
  and is the card's own from then on; a host
  with no text box writes it here.
- **The paper's own style, "Classic":** centred, the invitation's palette, fonts and words. No
  icons, cards or section styles; nothing added but the QR code, the link and the password.
- **Coloured paper** follows the cover, on all four pages: Date block and Full centred the page's
  surface; Champagne and Birthday cake (its floor) the accent; Wildflower its card's colour; Stamp
  and Playbill the inside of their border; Ticket the border itself.
- **Coloured paper off:** white, and that colour goes from the cover too, nothing else. Full
  centred, Birthday cake and Ticket lose nothing.
- **The schedule's events** can be left off the card one by one. Export waits until every page
  fits.
- **Start times:** while the schedule isn't on the card, every location needs one, asked in the
  print settings and printed under what happens there, every location's date with it when one is on another day; Export waits for them. The card's own,
  never online.
- **The reply** on the accent colour, with the coloured paper off too. On accent paper (Champagne,
  Birthday cake) in the colour of Champagne's small line; the Ticket's always in the dark strip's
  colour behind its small line.
- **Four sizes** on pages 2 to 4 (`paper.ts`): page title, lead (a half's title, the text over the
  locations), name, small text. The helpful notes' titles take the lead size when
  it fits the page in at most two lines, else the name's. When a page is full the whole card shrinks together.
- Lettering shrinks a little when a page is full, never cut off without the host being told.
- The choices are kept on the event, as a simple printable's are. Both print pages have a quiet
  Save beside Export: it keeps unfinished work too, and leaving unsaved asks first.

## Notes

- Not here: making the image files and the real QR code, for both kinds:
  `context/features/pending/printing-export.md`. Until then Export keeps the settings, as on the
  simple print page, and the QR code is the same stand-in.
- New field on the event card: `concertina` (`tinted`, `second`, `third`, `last`, `text`,
  `times`,
  `noteTexts`, `noteColors`, `hiddenEvents`, `locationTitle`, `scheduleTitle`, `contactTitle`, `replyTitle`), beside `print`, so an event that changes type keeps both.
- Every day of the schedule is printed: each date (no day names) over its lines, all centred (three days side by side, more in two columns). Times and titles, no
  notes. Helpful notes: up to three, opening on the online dress code and gifts, the card's own once edited (one emptied or switched off leaves the card, in the Content tab's bars with a switch, Remove only from the third on; an added one starts as the host's own online note); the dress code's colours behind a switch, off to start; the IBAN and the registry link stay out.
- Size: the strip is 14.8 x 42 cm, two on an A3 sheet.
- Starts on: with a schedule, Text + location (Location when the text is too long or missing),
  Schedule; without, Text, Location; without either, Location and what else there is. Page 4:
  Reply + contact when there is a contact.
- The mockups: `.superpowers/brainstorm/` (all-variants, Classic).
- **Built, not committed: the whole card.** Page 1 (approved 2026-12-28): the eight print covers
  (`src/components/print/covers/`), the paper's and the reply's colours (`paper.ts`). Pages 2 to 4
  (looks approved in the mock-up, 2026-12-28): `PaperPages.tsx`, sizes in `paper.ts`, the
  invitation text's fit in `HostWords.tsx`. The folding strip is `.strip*` in `globals.css`; the map
  is `context/map/invitation.md` (Print).
- **Decided for pages 2 to 4:** the text over the locations, two thirds to one; the last page
  stacked, contacts over the reply band; dress code and gifts are just the first two notes; the
  schedule's names and times are changed online only, on the card its title and which lines print.
- **The print panel** is a card per page (`ConcertinaPanel.tsx`), as the Content tab's. Checked in
  the app by the user (2026-12-28); long texts, Romanian, Hungarian and dark palettes in a scratch
  copy.
- Simplify: ran 2026-12-28
- **Small looks still open:** small
  text on Sunbaked's coloured papers is a little weak; Champagne on white paper, the bubbles over
  the glass nearly invisible (the user hasn't said).
- **The mock-up** of all four pages, every cover, light / dark / coloured paper off, drawn by the
  app's own components: `.superpowers/brainstorm/33518-1798448185/`, the newest
  `content/whole-card-v*.html`; made again with `node source/live/build.mjs <source/live> <content>
whole-card-vN.html` (full paths; its styles start from the last `npm run test:app` build).
- At completion: `context/features/pending/modular-print.md` is answered by this, so it moves out
  of `pending/`; the core spec's Print section and its "which slots" open question need updating.
