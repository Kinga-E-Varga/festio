# Map — Templates

The templates and their gallery. Part of `context/repo-map.md`.

## Templates — `src/templates/`

One file per template, **auto-discovered — no registration step.**

Two folders: `simple/` (basic invitations) and `modular/` (custom invitations). An id is unique across both.

- `index.ts` — `loadTemplate(id)` (the `/templates/<id>` page, the host's invitation page, the guest page) tries `simple/`, then `modular/`. `loadEventTemplate(event)` — an event's template, or the 404 page. `modularTemplates()` lists every modular template (`import.meta.glob`). Adding a template never touches this file.
- `simple/<id>/index.tsx` — a simple template (e.g. `simple/wolf-dance/`). Holds identity, package, palette, fonts, editable fields, sections, design. A field's `fallback` is `LocalizedText`: all three languages when it is a phrase, a plain string when it is sample content.
- `modular/<id>/index.ts` — a modular template (e.g. `modular/olive-garden/`), a preset only: `kind: "modular"`, palette id, font-pair id, `{ section, variant }` list, and `values` — only the samples it changes from `DEFAULTS`.
- `TemplateCard.tsx` — a simple template's card, loaded in the browser from `simple/`.
- `index.ts` also lists every template: `simpleTemplates()` and `modularTemplates()`, each a glob, by name.
- `gallery.ts` — `galleryItems(library, language)`: every card of the gallery, its entry (what it lists, a modular one's colours from its palette) and its picture's source together; a template that can't be drawn is left out here only.
- Every template sets `styles` (1–3, the gallery's Style filter); a simple one also `colorFamilies` (its two main colours) and `scheme` beside its palette (modular ones get both from the palette).

## Gallery — `src/components/gallery/`

`/templates`. The page (server) draws every template's picture and card; `GalleryGrid.tsx` (client) reads the filters from the address and hides the cards that don't match, so a filter never asks the server.

- `GalleryCard.tsx` — one template: its picture once near the screen (`WhenVisible.tsx`), the price badge, its colours along the foot on hover (always on touch screens; `swatches`, from `galleryItems`), the name and its package; opens `/templates/<id>` through `CardLink.tsx` (keeps `?draft=` and the Event filter `?kind=` from the address).
- `galleryPicture.tsx` — a template's picture drawn on the server (a simple card with its sample words, a modular cover); the cards and Create's invitation step. `TemplatePicture.tsx` — a frame at the card's shape for it, `width` wide: Create's invitation step and draft rows.
- `GalleryPreview.tsx` — `ModularCover` (the cover alone, `coverDesign`) and `SimpleCard` (the card on its ground), both laid out at the Overview's picture size and shrunk at one fixed scale.
- `FilterBar.tsx` — the filters: dropdowns from `nav` up, a Filters button and a panel from the foot below it; each choice a new address: Event, Package (Free / Standard · 100 RON / Signature · 200 RON), Colour, Style. `useFilterLabels.ts` — their words.
- `styles.ts` — the card's fixed size (`CARD_WIDTH`, `CARD_VARS`), the grid, the badge, the phone panel's chips and the colour swatch.
- The lists and the filter logic are `src/lib/gallery.ts`.
