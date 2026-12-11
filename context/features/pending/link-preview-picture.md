# Link preview picture

**Status: waiting for the design.** Split out of `context/features/database.md` (Link
previews).

What WhatsApp, Facebook and other chat apps show when an invitation link is pasted (Open
Graph tags). `noindex` doesn't stop them; it only keeps search engines away.

## Already in place

- The invitation page sets the preview title "You're invited", in the invitation's language,
  the same for Public and Protected (`openGraph` in `src/app/invite/[invite]/page.tsx`).
- A Protected invitation's browser tab also says "You're invited" until the password is
  typed; the event title shows after.

## Goals

- **One Festio picture for every invitation**, Public or Protected: a plain image file in the
  app, not stored per event. Nothing personal in it, so a forwarded Protected link reveals
  nothing.
- The invitation page's Open Graph tags point to it, so chat apps show it with the title.

## Open

- The design itself (the owner's): what it shows, in Festio's look.
- No words in the picture, or the same words in every language? The title already carries
  the invitation's language.
- Its size and format, for the chat apps that matter most (WhatsApp, Facebook, Messenger).

## Later, maybe

- A personal share picture made on request with `next/og` (names, date, the invitation's
  colours), for Public invitations only.
