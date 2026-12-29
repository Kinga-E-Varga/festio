# Current Feature: Print export

## Status

Completed

## Goals

- Export on the print page downloads real files, for every printable, simple and Signature, on
  every package.
- One format: a **PDF made for a print shop**, at the card's real size, not meant for editing.
- Professional print quality: words, drawings and the QR code as sharp shapes at any size, fonts
  inside the file, photos at 300 dots per inch where the upload is large enough.
- 3 mm of bleed on every side (the colour or photo runs past the cut line), with the cut size
  marked in the file.
- By the download, one line: take it to a print shop; at home, print at "Actual size".
- What is in them: a simple flat card, front and back; a simple folded card, the sheet's two
  sides; a Signature card, the whole strip.
- The files match the preview: fonts, colours, Romanian and Hungarian letters, the host's photos.
  They hold the paper alone: no fold shading, shadows, tilt or motion.
- A simple card's front is the event's own invitation, not the sample picture every event shows.
- The default second line is right for the event (today "before the 5th of august 2024").
- Export's message says what happened (today "on its way — not yet, though").
- It takes any printable, so the seating chart can reuse it later.

## Notes

- Plan: `context/plans/print-export.md`
- Spec: `context/features/pending/printing-export.md`. It said PNG; a PDF instead was agreed
  2026-12-29, as it carries the card's size and keeps its pages together. Update
  `context/project-overview.md` (Print, Out of scope) with this feature.
- **Simple card size** (2026-12-29): one PDF, made at A6 (a folded card's sheet at A5), no size
  choice and no new field. It is shapes, so it prints as sharp at A5 (A4 folded): the host or the
  shop scales it, and the instructions keep "anything between A6 and A5".
- The print instructions change with it: they promise images ("two images", "one image").
- The Signature strip is one piece, 148 x 420 mm. With its bleed it is 154 x 426 mm, longer than
  A3: a shop prints it on SRA3 (320 x 450 mm), two side by side. The instructions say A3 today. A home version, split
  over A4, only if hosts ask.
- The PDF's colours are screen colours (RGB); the shop converts them, so they can shift a little.
- Prints first; the other exports are a later feature.
- **No editable file** (2026-12-29). Tested: Canva's PDF import broke the spaces in words, swapped
  fonts and joined all the artwork into one piece. PowerPoint was turned down. Hosts edit in
  Festio. An SVG with its fonts, for design programs, is untested: only if hosts ask.
- Export still saves the settings, and waits while the card is incomplete. It still works on a
  past or kept event.
- The Signature strip is drawn from its four flat pages (the covers and `PaperPage`, 148 x 105 mm
  each), never from the folding preview (`.strip*` in `globals.css`).
- The covers' motion is switched off, not paused: paused, Champagne's largest bubble isn't drawn.
- Words are fitted once their fonts are in (`onFontsLoaded.ts`): the files must wait for that too.
- The sample picture is in `PrintPreview.tsx` (`Front`); the second line is `defaultNote`
  (`Print` in `messages/`).
- The QR code (`src/lib/qr.ts`, `PrintedQr.tsx`) must come out sharp: every square a whole number
  of pixels, no smoothing.
- **Before release, the QR code:** scan a Signature card from paper at the smallest size (25 mm
  with its margin), and with an older Android. If one fails, the code goes dark on light
  everywhere, on a pale tint of the band where it is dark.

- **Made on our server** (decided 2026-12-29), which draws the page with its own browser: real
  shapes and letters, and the same file whatever the host uses. PDF only: for sending online,
  hosts have the link. The plan settles its cost and a limit on exports.
- **It runs in a small private service of its own** on Cloud Run, same region, with Chrome in its
  container (agreed 2026-12-29): only the app can call it, it opens only Festio's own card pages
  and keeps nothing. While it works, Export says so ("Making your PDF…").
- Against abuse: exports limited per account (about 20 an hour), at most 2 copies of the service at
  once, the event's owner checked, the card page opened only with a signed pass for one event that
  ends after about 2 minutes, a budget alert. Over a limit, the host is told to try again later.
- **A past or kept event's print page is view only** (2026-12-29): its fields are locked, a short
  line says why, and Export makes the card as last saved, unfinished parts left out.
- The instructions add: four A6 cards fit on an A4 sheet, a print shop arranges them.
- Found in the samples: Chrome writes variable fonts into a PDF as drawn letters (Type 3), fixed
  weights as real fonts; masked drawings leave a faint line at their edge, plain SVG shapes don't;
  a page a fraction off its size shows a sliver at the right.
- The instructions also say why the edges look thick (2026-12-29): the file is 3 mm larger on every
  side, which the print shop cuts off, so borders look thicker in it than on the finished card. At
  the end of the instructions box.
- The simple card's border stays as online, about 1 mm once cut (2026-12-29).
- The QR code stays light on the band (2026-12-29): a test reader fails on some mid-tone bands, but
  the link is printed under it.
- Simplify: ran 2026-12-29
