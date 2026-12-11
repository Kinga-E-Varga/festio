# Simple palette roles

## Problem

A simple template's palette (`Palette` in `src/types/invitation.ts`) is ten
numbered slots, `color1` to `color10`. Their only meaning is the reply form's:
panel background, accent text, text, placeholder, hover, warning, then
optional extras. Nothing says which colours make up the card's own look.

So anything that wants "the card's colours" has to guess by position:

- **The gallery's colour bar** (`simpleSwatches` in `src/templates/gallery.ts`)
  takes the first six colours in the order the template's file lists them.
  Reordering the lines changes the bar though the card looks the same, and the
  bar shows the form's colours, not necessarily the card's. Wolf Dance's
  terracotta, its look's second colour, sits in the warning slot (`color6`).
- **The Colour tags** (`colorFamilies`) and the light/dark `scheme` are set by
  hand beside the palette for the same reason.

A modular palette has named roles (`surface`, `accent`, `secondary`, …), and
the gallery picks its colours by role.

Found while building the gallery (feature `template-gallery`).

## Idea

Give a simple palette named roles for the card's look, like a modular
palette's (ground, main, second, …), and have the reply form read its colours
from roles too. Then the colour bar picks by role, not position.

## Open questions

- One set of roles shared with modular palettes, or a smaller one of its own?
- The reply form reads the slots by number (`src/lib/invitation.ts`, `--c1`…):
  rename them all at once, or map the old slots onto roles?
- Existing events are drawn from their template's file, so a rename must keep
  every simple event drawing the same.
