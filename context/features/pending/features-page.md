# Features page

**Status:** a first version is live at `/features`, needs adjustments. Written 2026-12-27. What
to change is not decided yet.

## Why

The page was not designed for its place: it is the list that used to be About Festio's on the
home page, moved here 2026-12-21. Every step's Learn more on the home page now leads to it, so it
has to give the details behind those steps.

## Now

`Features` (`src/components/landing/`): big lines (`AboutList`), one open at a time, each opening
to one sentence and a picture (`AboutThings`). Five lines: invitations online and on paper, the
reply form, keeping track of guests, the seating plan, the small things.

## Goals

- More content: the details behind each of the home page's seven steps (choose, make it yours,
  reply form, send, replies, seating, print the seating plan).
- All words in EN, RO and HU.

## To look at

- The five lines don't match the seven steps: choosing an invitation, making it yours and
  printing the seating plan have no line of their own.
- Every Learn more opens the top of the page, not the part about its step.
- Some of its words may now repeat the home page's.
- Its pictures are shared with the home page: see `context/fixes/pending/about-festio-pictures.md`.

## Open questions

- Keep the list that opens line by line, or show everything on the page?
- What each part says and shows.
