# Printing export

**Status: next after the Signature printable.** Written 2026-12-27.

The print pages show the card, but Export only keeps its settings. This makes the files.

## Goals

- Export downloads print-quality PNGs: simple flat card, front and back; simple folded card, the
  sheet's two sides; Signature concertina card, the whole strip as one image.
- The files match the preview: fonts, colours, Romanian and Hungarian letters, the host's photos.
- A real QR code to the invitation's link, in place of the drawn stand-in (`QrStandIn`).
- A simple card's front is the event's own invitation, not the sample picture every event shows.
- The default second line is right for the event (today "before the 5th of august 2024").
- It takes any printable, so the seating chart can reuse it later.

## Notes

- PNG only, no PDF (core spec). Export still works on a past or kept event.
- The Signature strip is drawn from its four flat pages (the covers and `PaperPage`, 148 x 105 mm
  each), never from the folding preview: that one leans the pages (`--tilt`), darkens two of them
  and shades the folds, for the screen only (`.strip*` in `globals.css`).
- The covers' motion is switched off, not paused, as in the preview: paused, Champagne's largest
  bubble isn't drawn.

## Open questions

- Made in the browser or on the server?
- Size in pixels, and bleed for print shops.
- What the seating chart will print: paper sizes, number of pages.
