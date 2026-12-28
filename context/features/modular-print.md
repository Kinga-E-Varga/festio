# Modular print layout

**Status: not discussed yet.** Everything below must be discussed before work starts.

How a modular (Website) invitation looks when printed. The export itself (the PNG files)
is `printing-export.md`; the print page for simple templates is `../print.md`.

## Already settled (core spec, Print)

- A modular invitation gets a **separate printable layout**, not the online page.
- **Fixed slots, no free-form editing.**

## Today

- The print page (`src/app/[locale]/prints/[id]/page.tsx`) loads simple templates only
  (`loadSimpleTemplate`), so a modular event shows not found there.

## To discuss

- Which slots exist and what content can fill each (open in the core spec).
- How the layout takes the event's palette, font pair and photos.
