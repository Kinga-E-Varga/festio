# Gallery page weight

## Problem

The template gallery (`/templates`) sends more to the browser than its cards
need. It doesn't matter with today's three templates; it grows with every one
added.

- **A Card's whole template.** The page (`src/app/[locale]/templates/page.tsx`)
  hands each simple template's full object to `SimpleCard`
  (`src/components/gallery/GalleryPreview.tsx`), a client component, so all of
  it goes into the page: fields, labels, defaults, every language, not only
  what draws the card.
- **Every card's data up front.** A card's picture mounts only near the
  screen (`WhenVisible.tsx`), but its data (the Card's values, a Website's
  cover design) is in the page from the start, for every template, filtered
  out or not.

Found in the gallery's review (feature `template-gallery`), left until there
are enough templates for it to count.

## Idea

- Send a Card only what its picture needs, as a Website's cover already does
  (`coverDesign` keeps only the cover section).
- With many templates, load cards in pages ("Show more", in the gallery
  spec's Later list), so the page carries one page of cards' data, not all.
  Filters still never ask the server.

## Open questions

- When: at a set number of templates (e.g. 20), or when the page's size is
  measured as too big?
- Does "Show more" filter in the browser over all names and tags (small), and
  fetch only the pictures' data per page?
