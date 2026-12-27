# About Festio's pictures

**Status:** waits until everything they show is built. Written 2026-12-27.

## Problem

The pictures beside the home page's seven steps (`AboutFestio`) are partly stand-ins, drawn by
hand in `src/components/landing/AboutThings.tsx`: a reply question, the replies list with its
summary, the seating plan, the printed plan. They show roughly what Festio does, not what a host
will really see, and some of it (the seating chart, its printables) doesn't exist yet.

## Fix

Once everything is built, replace the stand-ins with pictures true to the real pages: the real
reply form, guest list, seating chart and printables.

## Notes

- The template pictures (choose, make it yours, send) already come from the real templates.
- `AboutThings` is shared with the Features page (`context/features/pending/features-page.md`):
  change both together.
- The words in the pictures stay in EN, RO and HU.
- They must fit both layouts: beside the words from `lg`, and the swiped steps on a phone.

## Open questions

- Screenshots, or the real components drawn with sample data (sharper, and they follow the
  language and later changes)?
- Depends on the seating chart and its printables, and the QR code on the printed invitation.
