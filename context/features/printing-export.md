# Printing export

**Status: next.** Written 2026-12-27; the QR code is done (2026-12-29).

The print pages show the card, but Export only keeps its settings. This makes the files.

## Goals

- Export downloads print-quality PNGs: simple flat card, front and back; simple folded card, the
  sheet's two sides; Signature concertina card, the whole strip as one image.
- The files match the preview: fonts, colours, Romanian and Hungarian letters, the host's photos.
- A simple card's front is the event's own invitation, not the sample picture every event shows.
- The default second line is right for the event (today "before the 5th of august 2024").
- It takes any printable, so the seating chart can reuse it later.
- Export's message says what happened (today "on its way — not yet, though").

## Notes

- PNG only, no PDF (core spec). Export still works on a past or kept event.
- The Signature strip is drawn from its four flat pages (the covers and `PaperPage`, 148 x 105 mm
  each), never from the folding preview: that one leans the pages (`--tilt`), darkens two of them
  and shades the folds, for the screen only (`.strip*` in `globals.css`).
- The covers' motion is switched off, not paused, as in the preview: paused, Champagne's largest
  bubble isn't drawn.
- Words are fitted to the page once their fonts are in (`onFontsLoaded.ts`): the files must wait for
  that too.
- The simple card's sample picture is in `PrintPreview.tsx`; the second line is `defaultNote`
  (`Print` in `messages/`).
- The QR code (`src/lib/qr.ts`, `PrintedQr.tsx`) must come out sharp: every square a whole number of
  pixels, no smoothing.

## Before release: the QR code

- On a Signature card the code takes the reply band's ink, so on most light palettes it is light on
  dark. A scanner that doesn't look for inverted codes reads none of them. The user's phone read the
  weakest pairings (Sunbaked, and the dark palettes with Stamp or Playbill) from a screen.
- Still to do: the same from paper at the smallest size (25 mm with its margin), and with an older Android. If one
  fails, the code goes dark on light everywhere, on a pale tint of the band where it is dark.

## Open questions

- Made in the browser or on the server? Recommended: the browser (no cost per export, the same
  fonts and layout as the preview), tested in Chrome, Safari and Firefox. The user hasn't decided.
- Size in pixels, and bleed for print shops.
- What the seating chart will print: paper sizes, number of pages.
