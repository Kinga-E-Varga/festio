# Current Feature: The printed QR code and the Signature card's own words

## Status

Completed

## Goals

**The QR code**

- A real code to the invitation's link in place of the drawn stand-in, on both kinds of printable.
- Large enough to scan from paper: with its clear margin, 21 mm on an A6 simple card (it was 17),
  about 25 mm at the smallest on a Signature one.
- On a Signature card it has no square behind it: it takes the ink of the reply's band.
- The warning before changing the link says to export the card again before printing it.

**The Signature card, small fixes**

- An untouched card starts as Text, Location, Reply, whatever else the invitation has.
- With no text online the card's text starts as Festio's own, for any celebration, in the
  invitation's language; so does a missing location title.
- The reply prints its title only, not the online note under it ("Save your seat…").
- Each location's small line can be reworded, added or emptied for the card alone, in one group with
  its start time (`placeLabels` on `concertina`, approved 2026-12-29).
- Contacts can be left off the card one by one (`hiddenPeople` on `concertina`, approved
  2026-12-29). With all of them off, Export waits.
- Reply and contact can be picked when it is too long to fit, so its contacts can be switched off.

## Notes

- Simplify: ran 2026-12-29
- The image files are the next feature: `context/features/pending/printing-export.md`.
- `qrCode` (`src/lib/qr.ts`, the free `uqr` library) makes
  it on the page from `invitationUrl`; `PrintedQr.tsx` draws it on both kinds. 21 mm wide on an A6
  simple card, about 25 mm at the smallest on a Signature one. Still to do: a scan from paper with
  a phone.
- On a Signature card the code has no square of its own: it takes the reply band's ink, so on most
  light palettes it is light on dark. The risk is that, not weak colours: a scanner that doesn't
  look for inverted codes reads none of them. The user's phone read the five weakest pairings and
  Coastal from a screen (2026-12-29). Before release: the same from paper, and with an older
  Android. If one fails, the code goes dark on light everywhere, on a pale tint of the band where
  the band is dark.
- On a Protected invitation the code opens the password page; the password is not in the code.
