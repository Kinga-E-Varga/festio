# Product

<!-- impeccable:product-schema 1 -->

Festio's full spec (features, packages, rules) is `context/project-overview.md`; it wins over
this file. This file adds only what design work needs on top of it.

## Platform

web

## Users

People hosting a party or celebration: birthdays, name days, baptisms, anniversaries,
graduations, weddings among them. Not weddings first: many sites already do wedding
invitations. Most are not planners; they make one invitation, share a link and watch replies.
Guests are anyone with the link, on a phone, with no account.

## Product Purpose

One place for an event's invitation, its replies and its guest list: the host picks a Free,
Standard or Signature invitation, shares it, guests reply for themselves and their family, the host sees who is
coming and prints the invitation.

## Positioning

Invitation, replies and guest list in one product, not three tools. Guests never sign up.
Privacy by design: Hidden / Public / Protected links, guest data deleted after the event.
English, Romanian and Hungarian. Prices in RON; one Free invitation a year per account.

## Brand Commitments

- Feel: calm and elegant, not playful. Plenty of space, serif headings, large invitation
  pictures, few words.
- App fonts Work Sans and Libre Baskerville; colours are the `@theme` tokens in
  `src/app/globals.css`; corners `rounded-ui`. Invitations keep their own looks.
- Plain, everyday words. British spelling in English.
- Every v1 feature may be shown as available, built or not; never an out-of-scope one.
- Never say how long a link stays blocked or why.
- The retention period is read from `src/lib/config.ts`, never written into copy.

## Evidence on Hand

Real template pictures (`src/components/gallery/galleryPicture.tsx`, `public/modular/`).
No testimonials, user numbers, ratings or press yet: never invent them.
