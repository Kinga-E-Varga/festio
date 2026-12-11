# Current Feature: Template gallery

## Status

Completed

## Goals

- A public `/templates` page, no sign-in, listing every template (simple and modular) on
  its own: adding a template file is enough.
- Each card shows the real invitation scaled down (simple: whole card; modular: cover
  only), the name and its type ("· Card" or "· Website", the public names) and a price badge (Free / 100 RON / 200 RON).
  A click opens `/templates/[id]`.
- Cards ordered by name, all packages mixed.
- A filter bar of dropdowns: Event, Type, Price, Colour, Style, with a Clear link. On
  phones, one Filters button opens a slide-up panel. Every choice is in the address
  (`?kind=wedding&type=modular`).
- Event options: every event kind, the most popular first (Wedding, Birthday, Christening,
  Kids' party, Engagement, Bachelor party, Dinner party, Reunion; not Other, which is every event). The nav's
  dropdown takes the first four of the same list.
- Colour: 8 families (Red, Pink, Orange, Yellow & gold, Green, Blue, Purple,
  Brown), up to 2, the palette's two main colours (accent and secondary, never the
  ground), tagged on the **palette** (simple: in the template's file; modular: the shared
  palettes in `src/modular/`). Plus **Dark**, from the palette's `scheme`, never
  tagged. Swatches in the dropdown.
- Style: 8 (Elegant, Romantic, Minimal, Modern, Playful, Rustic & natural, Botanical, Bold), up to
  3, tagged in each template's file.
- The landing page's top bar (`LandingHeader`) gets a nav: in the middle on wide screens
  and big tablets, a slide-out side nav on phones. Its "Invitations" item has a dropdown
  (All, Wedding, Birthday, Christening, Kids' party) linking to `/templates` with that
  filter on.
- The dashboard's "New event" button opens `/templates`.
- Kept light: no database reads, built ahead of time; cards render as they scroll into
  view; covers still, photos lazy; one fixed CSS scale per card.

## Notes

- **Before `/feature complete`: remind the user to check every Colour and Style tag** (the palettes' `colorFamilies`, the templates' `styles`). Done: colours (new list, retagged, Wolf Dance Green + Brown) and styles (up to 3, Coastal Fun + Bold, Rustic shown as "Rustic & natural").
- Simplify: ran 2026-12-11
- Plan: `context/plans/template-gallery.md`
- Spec: `context/features/template-gallery.md`. Step 1 of event making
  (`context/features/event-making.md`, not settled yet).
- New work: a "cover only" render of a modular invitation, without motion.
- Existing templates need Colour (on their palettes) and Style tags.
- Before going live, Christening, Birthday and Kids' party each need at least one
  template; today all three templates are weddings only. Not part of this feature.
- Later: most popular first (needs a count of events per template); more types.
