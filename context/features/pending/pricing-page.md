# Pricing page

**Status:** decided in outline, not built. Moved out of the landing page 2026-12-27. Until it is
built, `/pricing` says "coming soon" (`src/app/[locale]/pricing/page.tsx`); the header links
to it.

## Goals

- **The comparison table** (decided 2026-12-21, look C): the three packages as columns (name,
  price), a row per feature with ticks, a button per package under it. The rows:
  - Free, Standard and Signature invitations
  - Signature's own sections, colours and fonts (the full list of what customising the design
    means belongs here; the home page only says "Customise the wording and design")
  - reply questions, guest list and replies, printable invitation
  - seating chart
- **The same note as the home page** under it: prices are per event, paid once; one Free
  invitation a year; an upgrade costs the difference.
- **The FAQ** under that, as a section of this page. The landing page has none.
- All words in EN, RO and HU, British spelling in English. The home page's look (`Landing`
  styles in `src/components/landing/styles.ts`).

## Notes

- The home page already has the packages: `PackagesSection` (three columns from `lg`) and
  `PackagesTable` (one tick table below it). Reuse the rows and styles where they fit.
- Prices and what each package covers come from `src/lib/packages.ts`, never written out.
- Unbuilt v1 features (the seating chart) are shown as available: the site goes public only once
  they are built. Never the out-of-scope ones.
- Never say how long a link stays blocked or why (Terms only).
- Bespoke's line goes under the table later, once Contact works (`bespoke.md`).

## Open questions

- Which questions the FAQ answers.
- Where each package's button leads: the gallery filtered to it, like the home page's Browse
  links, or Create.
