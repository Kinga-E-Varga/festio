# Current Feature: Dashboard and landing polish

## Status

Completed

## Goals

- **Landing header:** bell and cart icons in gold; signed out, a gold Sign in circle with a person icon (`user`, new in `icons.tsx`) in the account circle's place; no alert bubble at 0
- **Footer:** the language switcher is one green box with the current code, opening the language list above it; column titles, links and the bottom line in `primary-900`, links underline on hover; the search on `neutral-50`, its icon and placeholder in `secondary-600`, its hover and active border as the other searches'
- **Logo:** one lockup, `festio-lockup.svg` (the old alt, renamed); `festio-icon-colour.svg` deleted, the page test checks the monochrome icon instead
- **Landing header's boxes (alerts, cart, account):** the gaps above and below the list stay put as it scrolls; the account list pulled out evenly on both sides, so its rules and links sit centred
- **Side panel:** content lined up with the nav (22px, 26px from `wide`), the header stays put as the content scrolls, the scrollbar just past the content
- **Account list:** icons and links line up with the panel's title; the logo links to `/`
- **Event picker:** the chevron in a nav link's icon place, the name and date line up with the links; the picked event's date with its year (`PICKED_DATE_PARTS`)
- **Overview:** the simple card's preview in the same box as the modular one (`usePreviewFit`), the guest page's ground and shadow around it; no joined event box
- **Settings:** its bar's top line empty (no today's date)
- **Counts:** a bubble only when there is something new (bar actions, More menu)
- **`light-scroll`:** one utility for a scrollbar on a light box, replacing the repeated `[--scroll-track:…]`
- **Cover 10:** the art never closer than 16px to the screen's sides at every width

## Notes

- Done in another session and here, without a plan; this file written from the diff at the end.
- Riding along, uncommitted: the `context/` edits (`database.md` moved out of `pending/`, the map and overview updates, the new pending feature notes).
- Simplify: ran 2026-12-11
